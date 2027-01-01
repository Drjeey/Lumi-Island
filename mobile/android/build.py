"""Builds the signed Android app: python mobile/android/build.py

Needs a JDK 17 and the Android SDK (platform 35, build-tools 35.0.0). By default both are
in ~/android-tools; LUMI_JDK and LUMI_SDK point elsewhere. The signing key lives outside the
project in ~/lumi-android-key. Keep it: without it, a new version can't update an installed Lumi.
"""
import ast, os, re, secrets, shutil, subprocess, zipfile
import xml.etree.ElementTree
from pathlib import Path

VERSION, CODE = "0.4.0", 4
HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
TOOLS = Path.home() / "android-tools"
JDK = Path(os.environ.get("LUMI_JDK", TOOLS / "jdk")) / "bin"
SDK = Path(os.environ.get("LUMI_SDK", TOOLS / "sdk"))
BT = SDK / "build-tools/35.0.0"
JAR = SDK / "platforms/android-35/android.jar"
ZXING = TOOLS / "lib/core-3.5.3.jar"  # reads the pairing code; Apache 2.0, from Maven Central
KEY = Path.home() / "lumi-android-key"
EXE = ".exe" if os.name == "nt" else ""
OUT = ROOT / "build/android"


def run(*a, **k):
    subprocess.run([str(x) for x in a], check=True, **k)


def key():
    """Makes the signing key once; later builds reuse it."""
    ks, pw = KEY / "lumi.p12", KEY / "password.txt"
    if not ks.exists():
        KEY.mkdir(exist_ok=True)
        pw.write_text(secrets.token_urlsafe(24))
        run(JDK / f"keytool{EXE}", "-genkeypair", "-keystore", ks, "-storetype", "PKCS12", "-alias", "lumi",
            "-keyalg", "RSA", "-keysize", "4096", "-validity", "10950", "-dname", "CN=Lumi", "-storepass:file", pw)
    return ks, pw


def skins():
    """The PC's skins for the island: names and colours from lumi/config.py, drawings from ui/lumi-skins.js."""
    config = (ROOT / "lumi/config.py").read_text(encoding="utf-8")
    names = ast.literal_eval(re.search(r"^SKINS = (\{.*?^\})", config, re.M | re.S)[1])
    art = dict(re.findall(r"^    (\w+): `(.*?)`", (ROOT / "ui/lumi-skins.js").read_text(encoding="utf-8"), re.M | re.S))
    assert set(art) == set(names) - {"classic"}, "ui/lumi-skins.js and SKINS in lumi/config.py don't match"
    xml_text = "<skins>" + "".join(f'<skin id="{i}" name="{s["name"]}" color="{s["color"] or ""}">{art.get(i, "")}</skin>'
                                   for i, s in names.items()) + "</skins>"
    for shape in xml.etree.ElementTree.fromstring(xml_text).iter("path"):  # the phone reads it as XML
        odd = set(re.findall("[A-Za-z]", shape.get("d"))) - set("MmLlHhVvCcSsQqTtZz")
        assert not odd, f"Skins.java can't draw the path command {odd}"
    (OUT / "assets/skins.xml").write_text(xml_text, encoding="utf-8", newline="\n")


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    for d in ("assets", "gen", "classes", "dex"):
        (OUT / d).mkdir(parents=True)
    skins()
    page = (ROOT / "design/mobile/all-lumi.html").read_text(encoding="utf-8")
    page, n = re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>\n', "", page)
    assert n == 1 and "https://" not in page, "the app's page must not load anything from the web"
    (OUT / "assets/index.html").write_text(page, encoding="utf-8", newline="\n")
    # Lumi's room, and the gamepad, which friends' browsers get from the PC as the very same page
    for name, at in (("room", "design/mobile/room.html"), ("pad", "ui/pad/index.html")):
        page = (ROOT / at).read_text(encoding="utf-8")
        assert "https://" not in page, f"{at} must not load anything from the web"
        (OUT / f"assets/{name}.html").write_text(page, encoding="utf-8", newline="\n")
    # The 3D room itself, exactly as the PC app has it. The phone only opens Lumi's Nook (room-phone.js)
    shutil.copytree(ROOT / "ui/room", OUT / "assets/room")
    shutil.copy(ROOT / "design/mobile/room-phone.js", OUT / "assets/room/phone.js")
    room = OUT / "assets/room/index.html"
    last = '<script src="app-room.js"></script>'
    page = room.read_text(encoding="utf-8")
    assert page.count(last) == 1, "ui/room/index.html no longer ends with app-room.js"
    room.write_text(page.replace(last, '<script src="phone.js"></script>\n' + last), encoding="utf-8", newline="\n")

    run(BT / f"aapt2{EXE}", "compile", "--dir", HERE / "res", "-o", OUT / "res.zip")
    run(BT / f"aapt2{EXE}", "link", OUT / "res.zip", "-I", JAR, "--manifest", HERE / "AndroidManifest.xml",
        "--java", OUT / "gen", "-A", OUT / "assets", "--min-sdk-version", "26", "--target-sdk-version", "35",
        "--version-code", CODE, "--version-name", VERSION, "-o", OUT / "raw.apk")
    src = [*(HERE / "src").rglob("*.java"), *(OUT / "gen").rglob("*.java")]
    run(JDK / f"javac{EXE}", "-encoding", "utf-8", "-source", "11", "-target", "11", "-Xlint:-options",
        "-classpath", f"{JAR}{os.pathsep}{ZXING}", "-d", OUT / "classes", *src)
    java = JDK / f"java{EXE}"
    run(java, "-cp", BT / "lib/d8.jar", "com.android.tools.r8.R8", "--release", "--lib", JAR, "--pg-conf", HERE / "keep.pro", "--min-api", "26",
        "--output", OUT / "dex", *(OUT / "classes").rglob("*.class"), ZXING)
    # The page can only call methods that still carry this label after shrinking
    label = "JavascriptInterface;"
    dump = subprocess.run([str(BT / f"dexdump{EXE}"), "-a", str(OUT / "dex/classes.dex")], check=True, capture_output=True, text=True).stdout
    wanted = (HERE / "src/com/drjeey/lumi/MainActivity.java").read_text(encoding="utf-8").count("@JavascriptInterface")
    assert dump.count(label) >= wanted, f"only {dump.count(label)} of {wanted} functions reach the page"
    with zipfile.ZipFile(OUT / "raw.apk", "a", zipfile.ZIP_DEFLATED) as z:
        z.write(OUT / "dex/classes.dex", "classes.dex")
    run(BT / f"zipalign{EXE}", "-f", "-P", "16", "4", OUT / "raw.apk", OUT / "aligned.apk")
    ks, pw = key()
    apk = ROOT / f"dist/Lumi-Android-{VERSION}.apk"
    apk.parent.mkdir(exist_ok=True)
    signer = (java, "-jar", BT / "lib/apksigner.jar")
    run(*signer, "sign", "--ks", ks, "--ks-key-alias", "lumi", "--ks-pass", f"file:{pw}", "--out", apk, OUT / "aligned.apk")
    run(*signer, "verify", "--verbose", "--min-sdk-version", "26", apk)
    Path(f"{apk}.idsig").unlink(missing_ok=True)
    print(apk, round(apk.stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main()
