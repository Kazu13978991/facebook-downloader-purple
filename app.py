import os
import uuid
import threading
from flask import Flask, render_template, request, jsonify, send_file
import yt_dlp

app = Flask(__name__)

DOWNLOAD_DIR = "downloads"
os.makedirs(DOWNLOAD_DIR, exist_ok=True)

@app.route("/")
def home():
    return render_template("index.html")



@app.route("/information")
def information():
    return render_template("information.html")


@app.route("/about")
def about():
    return render_template("about.html")


@app.route("/contact")
def contact():
    return render_template("contact.html")


@app.route("/terms")
def terms():
    return render_template("terms.html")


@app.route("/privacy")
def privacy():
    return render_template("privacy.html")


@app.route("/disclaimer")
def disclaimer():
    return render_template("disclaimer.html")

@app.route("/api/info", methods=["POST"])
def video_info():
    data = request.get_json(silent=True) or {}
    url = data.get("url", "").strip()

    if not url or not any(x in url.lower() for x in [
        "facebook.com", "fb.watch"
    ]):
        return jsonify({"error": "Please enter a valid Facebook video URL."}), 400

    try:
        options = {
            "quiet": True,
            "no_warnings": True,
            "skip_download": True,
            "noplaylist": True,
            "socket_timeout": 20,
        }

        with yt_dlp.YoutubeDL(options) as ydl:
            info = ydl.extract_info(url, download=False)

        return jsonify({
            "title": info.get("fulltitle") or info.get("title") or "Facebook Video",
            "thumbnail": info.get("thumbnail"),
            "duration": info.get("duration"),
            "formats": [
                {
                    "format_id": f.get("format_id"),
                    "quality": f.get("format_note") or f.get("height") or "Available quality"
                }
                for f in info.get("formats", [])
                if f.get("vcodec") != "none" and f.get("format_id")
            ][:15]
        })

    except Exception:
        return jsonify({
            "error": "Unable to access this video. It may be private, restricted, or unavailable. Please try another public Facebook video."
        }), 400


@app.route("/api/download", methods=["POST"])
def download_video():
    data = request.get_json(silent=True) or {}
    url = data.get("url", "").strip()
    quality = data.get("quality", "720")

    formats = {
        "360": "bestvideo[height<=360]+bestaudio/best[height<=360]/best",
        "720": "bestvideo[height<=720]+bestaudio/best[height<=720]/best",
        "1080": "bestvideo[height<=1080]+bestaudio/best[height<=1080]/best"
    }

    if quality not in formats:
        return jsonify({"error": "Invalid video quality."}), 400

    if not url or not any(x in url.lower() for x in [
        "facebook.com", "fb.watch"
    ]):
        return jsonify({"error": "Invalid Facebook URL."}), 400

    filename = str(uuid.uuid4())
    output = os.path.join(DOWNLOAD_DIR, filename + ".%(ext)s")

    options = {
        "format": formats[quality],
        "outtmpl": output,
        "merge_output_format": "mp4",
        "quiet": True,
        "no_warnings": True,
        "noplaylist": True,
        "socket_timeout": 30,
    }

    try:
        with yt_dlp.YoutubeDL(options) as ydl:
            ydl.download([url])

        files = [
            os.path.join(DOWNLOAD_DIR, f)
            for f in os.listdir(DOWNLOAD_DIR)
            if f.startswith(filename + ".")
        ]

        if not files:
            return jsonify({"error": "Download file was not created."}), 500

        filepath = files[0]

        return send_file(
            filepath,
            as_attachment=True,
            download_name="facebook_video.mp4"
        )

    except Exception:
        return jsonify({
            "error": "Download failed. The video may be restricted or unavailable."
        }), 400


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=False)
