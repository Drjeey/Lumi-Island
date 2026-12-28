package com.drjeey.lumi;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.graphics.ImageFormat;
import android.hardware.Camera;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.SurfaceHolder;
import android.view.SurfaceView;
import android.widget.FrameLayout;
import android.widget.TextView;
import android.widget.Toast;

import com.google.zxing.BinaryBitmap;
import com.google.zxing.DecodeHintType;
import com.google.zxing.PlanarYUVLuminanceSource;
import com.google.zxing.ReaderException;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;

import java.util.Collections;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Reads the pairing code off the PC's screen. Frames are looked at and dropped; nothing is saved. */
@SuppressWarnings("deprecation")  // the old camera API: one class instead of five, and still in every phone
public class Scan extends Activity implements SurfaceHolder.Callback, Camera.PreviewCallback {
    private SurfaceView view;
    private Camera camera;
    private int width, height;
    private boolean surface, done;
    private ExecutorService reader;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        view = new SurfaceView(this);
        view.getHolder().addCallback(this);
        root.addView(view, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));
        TextView text = new TextView(this);
        text.setText("Point me at the code on your PC");
        text.setTextSize(22);
        text.setTextColor(Color.WHITE);
        text.setGravity(Gravity.CENTER);
        text.setShadowLayer(12, 0, 0, Color.BLACK);
        int pad = (int) (72 * getResources().getDisplayMetrics().density);
        text.setPadding(pad / 3, pad, pad / 3, pad);
        root.addView(text, new FrameLayout.LayoutParams(-1, -2, Gravity.TOP));
        setContentView(root);
        reader = Executors.newSingleThreadExecutor();
        if (!allowed()) requestPermissions(new String[]{Manifest.permission.CAMERA}, 0);
    }

    private boolean allowed() {
        return checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED;
    }

    @Override
    public void onRequestPermissionsResult(int request, String[] names, int[] results) {
        if (allowed()) begin();
        else if (results.length > 0) leave("I need the camera to read the code. You can allow it in Android's settings.");
    }

    private void leave(String why) {
        Toast.makeText(this, why, Toast.LENGTH_LONG).show();
        finish();
    }

    private void begin() {
        if (camera != null || !surface || !allowed()) return;
        try {
            camera = Camera.open();
            if (camera == null) throw new RuntimeException("no back camera");
            Camera.Parameters p = camera.getParameters();
            Camera.Size best = null;
            for (Camera.Size s : p.getSupportedPreviewSizes())  // near 1280 wide: sharp enough, quick to read
                if (best == null || Math.abs(s.width - 1280) < Math.abs(best.width - 1280)) best = s;
            width = best.width;
            height = best.height;
            p.setPreviewSize(width, height);
            p.setPreviewFormat(ImageFormat.NV21);
            List<String> modes = p.getSupportedFocusModes();
            if (modes != null && modes.contains(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE))
                p.setFocusMode(Camera.Parameters.FOCUS_MODE_CONTINUOUS_PICTURE);
            camera.setParameters(p);
            Camera.CameraInfo info = new Camera.CameraInfo();
            Camera.getCameraInfo(0, info);
            camera.setDisplayOrientation(info.orientation);  // this screen is always upright
            FrameLayout.LayoutParams fit = (FrameLayout.LayoutParams) view.getLayoutParams();
            int across = getResources().getDisplayMetrics().widthPixels, tall = across * width / height;
            if (fit.height != tall) {
                fit.width = across;
                fit.height = tall;
                view.setLayoutParams(fit);
            }
            camera.setPreviewDisplay(view.getHolder());
            camera.addCallbackBuffer(new byte[width * height * 3 / 2 + 1]);
            camera.setPreviewCallbackWithBuffer(this);
            camera.startPreview();
        } catch (Exception e) {
            leave("I couldn't open the camera.");
        }
    }

    private void end() {
        if (camera == null) return;
        camera.setPreviewCallbackWithBuffer(null);
        camera.stopPreview();
        camera.release();
        camera = null;
    }

    @Override
    public void onPreviewFrame(byte[] frame, Camera from) {
        if (reader.isShutdown()) return;
        reader.execute(() -> {
            String found = null;
            try {
                found = new QRCodeReader().decode(new BinaryBitmap(new HybridBinarizer(
                                new PlanarYUVLuminanceSource(frame, width, height, 0, 0, width, height, false))),
                        Collections.singletonMap(DecodeHintType.TRY_HARDER, true)).getText();
            } catch (ReaderException | RuntimeException none) {
                // no code in this frame, or one too garbled to read
            }
            Uri code = found == null ? null : Uri.parse(found);
            runOnUiThread(() -> {
                if (done) return;
                if (Link.isCode(code)) {
                    done = true;
                    setResult(RESULT_OK, new Intent().setData(code));
                    finish();
                } else if (camera == from) {
                    from.addCallbackBuffer(frame);
                }
            });
        });
    }

    @Override
    public void surfaceCreated(SurfaceHolder h) {
        surface = true;
        begin();
    }

    @Override
    public void surfaceChanged(SurfaceHolder h, int format, int w, int hh) { }

    @Override
    public void surfaceDestroyed(SurfaceHolder h) {
        surface = false;
        end();
    }

    @Override
    protected void onDestroy() {
        reader.shutdown();
        super.onDestroy();
    }
}
