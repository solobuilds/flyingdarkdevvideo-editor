<div align="center">
  <img src="../../apps/web/public/logo.png" alt="FlyingDarkDev Logo" width="80" />
  <h1>Transcription Service</h1>
  <p><strong>Auto-captioning and audio-to-text powered by Whisper & Modal.</strong></p>
</div>

---

## 🎙️ Overview

This service handles the heavy lifting of audio transcription for FlyingDarkDev. It uses OpenAI's **Whisper** model and runs on **Modal** for scalable, high-performance processing.

## 🚀 Setup Guide

Follow these steps to get the transcription service up and running.

### 1. Environment Preparation

Ensure you are in the `apps/transcription` directory:
```bash
cd apps/transcription
```

### 2. Virtual Environment

Create and activate a Python virtual environment:

**Windows:**
```bash
python -m venv env
env\Scripts\activate
```

**macOS/Linux:**
```bash
python -m venv env
source env/bin/activate
```

> **💡 Pro Tip:** If VS Code/Cursor shows import errors, select the interpreter at `env/Scripts/python.exe`.

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Modal Integration

We use [Modal](https://modal.com/) to run Whisper with dedicated RAM and GPU resources.

1. **Create an account** at [modal.com](https://modal.com/).
2. **Authenticate** your local machine:
   ```bash
   python -m modal setup
   ```

### 5. Deployment

1. **Test the function** locally:
   ```bash
   modal run transcription.py
   ```

2. **Deploy to production**:
   ```bash
   modal deploy transcription.py
   ```

---

## 🔒 Security & Secrets

The service interacts with **Cloudflare R2** to securely download audio and delete it after processing.

### Required Secrets

You need to configure the following in [Modal Secrets](https://modal.com/secrets):
- Name the secret: `flyingdarkdev-r2-secrets`
- Required variables (from your `.env.local`):

```env
CLOUDFLARE_ACCOUNT_ID=your-account-id
R2_ACCESS_KEY_ID=your-access-key-id
R2_SECRET_ACCESS_KEY=your-secret-access-key
R2_BUCKET_NAME=flyingdarkdev-transcription
```

---

<div align="center">
  <p>Part of the FlyingDarkDev Monorepo</p>
</div>
