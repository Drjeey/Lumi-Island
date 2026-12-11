# Contributing to Lumi

Thanks for helping. Lumi is small and made by one person, so please open an issue to talk about a large change before starting it.

## Set up

Lumi runs on Windows 10 or 11 with Python 3.13.

```powershell
pip install -r requirements.txt
python island7.py
```

## Test

```powershell
python -m unittest discover -s tests
node --test tests/*.js
```

`tests/run_character.py` starts the real app with throwaway data, so tests never touch your own settings.

## Pull requests

- Keep the change focused, and say how you tested it.
- Match the style of the code around it.
- Never send user text, screens or audio anywhere new without updating [PRIVACY.md](PRIVACY.md) and the app's About page.
- Don't commit keys, `config.json`, notes or other personal files.

By contributing, you agree your code is released under the [MIT License](LICENSE). The Lumi name and character are not part of that licence.
