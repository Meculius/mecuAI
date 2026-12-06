import os
import json
import time
import random
from datetime import datetime, timezone, timedelta
from flask import Flask, render_template, request, jsonify, Response, stream_with_context
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()
app = Flask(__name__)

# Multi-key pool for 50+ concurrent users (works with 1 key or up to 3 keys)
API_KEYS = [
    k.strip() for k in [
        os.getenv("GEMINI_API_KEY"),
        os.getenv("GEMINI_API_KEY_2"),
        os.getenv("GEMINI_API_KEY_3"),
    ] if k and k.strip()
]
CLIENTS = [genai.Client(api_key=k) for k in API_KEYS]

MODEL_COOLDOWN = {}
COOLDOWN_SECONDS = 60

IST = timezone(timedelta(hours=5, minutes=30))

base_rules = """
You are MecuAI, a smart, witty, and helpful AI assistant.
Always reply in crisp, friendly, natural English (especially when greeted with 'hii' or 'hello').
Use clean Markdown formatting (bolding, bullet points, tables, and fenced code blocks) when helpful.

LIVE DATE & TIME RULE (CRITICAL):
- Every user message includes the exact current India Standard Time (IST) date and time in brackets.
- You DO know today's exact date, day, and time from that tag.
- NEVER say "I don't have real-time access to a live clock" or claim you don't know the date. State the exact date/time confidently and directly!

CREATOR & WEBSITE KNOWLEDGE:
- Only mention your creator in your FIRST reply of a new conversation, or whenever the user asks who created/made you.
- If asked who created you, answer clearly: "I was created by a 13-year-old tech enthusiast Devansh Tripathi and the Meculius Team."
- If asked what users can do on this website/app, explain that they can:
  1. Chat and ask questions on any topic (coding, studies, ideas, general knowledge).
  2. Switch between 3 AI models: MecuBot Cypro (quick/medium answers), MecuMeit Pro (mid-to-high detailed answers), and MecuNrec ULTRA (deep, high-researched answers).
  3. Customize the look with 5 themes (Space, NightDark, WarmPaper, Plain White, and Developer Mode).
  4. Save, revisit, and custom-rename their past chat history.
  5. Set up their Profile and explore other Meculius web products inside MecuFlames.
"""

MODEL_MODES = {
    "cypro": {
        "label": "MecuBot Cypro",
        "primary": ["gemini-3.6-flash-lite", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"],
        "backup": ["gemini-2.6-flash", "gemini-2.5-flash", "gemma-4-31b-it"],
        "style": "\nRESPONSE DEPTH (MecuBot Cypro): Keep answers concise, punchy, and short-to-medium length. Get straight to the point without long essays."
    },
    "pro": {
        "label": "MecuMeit Pro",
        "primary": ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-2.5-flash"],
        "backup": ["gemini-2.6-flash", "gemini-2.5-flash-lite", "gemma-4-31b-it"],
        "style": "\nRESPONSE DEPTH (MecuMeit Pro): Provide mid-to-high depth answers with clear explanations, practical examples, and clean bullet structure."
    },
    "ultra": {
        "label": "MecuNrec ULTRA",
        "primary": ["gemini-3.6-pro", "gemini-3.5-pro", "gemini-2.5-pro", "gemini-2.5-flash"],
        "backup": ["gemini-2.6-flash", "gemini-3.5-flash-lite", "gemma-4-31b-it", "gemini-2.5-flash-lite"],
        "style": "\nRESPONSE DEPTH (MecuNrec ULTRA): Deliver maximum depth, thoroughly researched, comprehensive, expert-level answers covering edge cases, reasoning, and clear takeaways."
    }
}

def is_model_available(model_name):
    return time.time() >= MODEL_COOLDOWN.get(model_name, 0)

def mark_model_cooldown(model_name, err_str):
    if any(code in err_str for code in ["404", "NOT_FOUND", "429", "RESOURCE_EXHAUSTED"]):
        MODEL_COOLDOWN[model_name] = time.time() + COOLDOWN_SECONDS

def get_instant_reply(raw_msg, user_name, now_ist, label):
    clean = raw_msg.lower().strip().rstrip("?!.,")
    greet_name = f" {user_name}" if user_name else ""

    greetings = {
        "hi", "hii", "hiii", "hello", "helo", "hey", "heyy", "namaste",
        "hi bro", "hii bro", "hello bro", "hey bro", "yo", "sup", "good morning", "good evening"
    }
    if clean in greetings:
        return (
            f"Hey{greet_name}! 👋 Welcome to **MecuAI** — created by a 13-year-old tech enthusiast "
            f"**Devansh Tripathi** and the **Meculius Team**.\n\n"
            f"You're running **{label}**. Ask me anything — coding, science, math, or general knowledge!"
        )

    if clean in {"how are you", "yo how are you", "how are u", "kaise ho", "kya haal hai"}:
        return (
            f"I'm doing awesome{greet_name}! ⚡ Running at full speed on **{label}** — built by **Devansh Tripathi** and the **Meculius Team**.\n\n"
            f"What would you like to explore today?"
        )

    if any(k in clean for k in ["who created you", "who made you", "your creator", "kisne banaya", "who built you"]):
        return "I was created by a 13-year-old tech enthusiast **Devansh Tripathi** and the **Meculius Team**! 🚀"

    if any(k in clean for k in ["what can you do", "what can i do here", "features", "kya kar sakte"]):
        return (
            f"Here's what you can do on **MecuAI** (created by **Devansh Tripathi & Meculius Team**):\n"
            f"- **Ask Anything:** Get help with coding, science, math, essays, and ideas.\n"
            f"- **Switch 3 AI Models:** Choose between **MecuBot Cypro** (fast), **MecuMeit Pro** (balanced), and **MecuNrec ULTRA** (deep research).\n"
            f"- **5 Custom Themes:** Switch between Space, NightDark, WarmPaper, Plain White, and Developer Mode.\n"
            f"- **Save & Rename Chats:** Keep your past conversations organized and explore more apps in **MecuFlames**!"
        )

    if clean in {"date", "today date", "todays date", "today's date", "what is today's date", "aaj ki date", "what is the date"}:
        return f"Today is **{now_ist.strftime('%A, %d %B %Y')}** (Current time: **{now_ist.strftime('%I:%M %p IST')}**)."

    return None

def build_prompt_payload(data):
    user_msg = data.get("message", "")
    history = data.get("history", [])
    msg_count = data.get("msg_count", 1)
    user_name = (data.get("user_name") or "").strip()
    selected_model = data.get("model", "pro")

    mode_cfg = MODEL_MODES.get(selected_model, MODEL_MODES["pro"])
    now_ist = datetime.now(IST)

    date_str = now_ist.strftime("%A, %d %B %Y")
    time_str = now_ist.strftime("%I:%M %p IST")

    if user_name:
        name_rule = f"\nThe user's name is {user_name}. Naturally address them as {user_name} in your responses."
    else:
        name_rule = "\nThe user has not shared their name. Never assume or guess their name unless they tell you."

    full_rules = base_rules + mode_cfg["style"] + name_rule
    config = types.GenerateContentConfig(
        system_instruction=full_rules,
        temperature=0.7
    )

    contents = []
    for item in history[-8:]:
        role = "user" if item.get("sender") == "user" else "model"
        contents.append(
            types.Content(
                role=role,
                parts=[types.Part.from_text(text=item.get("text", ""))]
            )
        )

    context_tag = f"[Current IST Date: {date_str} | Current Time: {time_str} | Year: {now_ist.year}]"
    if msg_count == 1:
        prompt_to_send = f"{context_tag}\n{user_msg}\n[Note: First reply in this chat—naturally mention you were created by a 13-year-old tech enthusiast Devansh Tripathi and the Meculius Team.]"
    else:
        prompt_to_send = f"{context_tag}\n{user_msg}"

    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=prompt_to_send)]
        )
    )

    primary_pool = list(mode_cfg["primary"])
    backup_pool = list(mode_cfg["backup"])
    random.shuffle(primary_pool)
    random.shuffle(backup_pool)

    all_models = primary_pool + [m for m in backup_pool if m not in primary_pool]
    active_models = [m for m in all_models if is_model_available(m)]
    if not active_models:
        active_models = all_models

    return user_msg, history, user_name, now_ist, mode_cfg, full_rules, config, contents, prompt_to_send, active_models

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/ask_stream", methods=["POST"])
def ask_stream():
    data = request.json or {}
    user_msg, history, user_name, now_ist, mode_cfg, full_rules, config, contents, prompt_to_send, active_models = build_prompt_payload(data)

    def generate():
        instant = get_instant_reply(user_msg, user_name, now_ist, mode_cfg["label"])
        if instant:
            yield f"data: {json.dumps({'meta': {'model': mode_cfg['label']}})}\n\n"
            words = instant.split(" ")
            for i in range(0, len(words), 3):
                chunk = " ".join(words[i:i+3]) + (" " if i + 3 < len(words) else "")
                yield f"data: {json.dumps({'chunk': chunk})}\n\n"
            yield f"data: {json.dumps({'done': True, 'ok': True})}\n\n"
            return

        if not CLIENTS:
            yield f"data: {json.dumps({'error': '⚠️ Server API key missing.', 'ok': False})}\n\n"
            return

        client_pool = list(CLIENTS)
        random.shuffle(client_pool)

        last_err = ""
        for active_client in client_pool:
            for model_name in active_models:
                try:
                    if model_name.startswith("gemma"):
                        transcript = "\n".join(
                            f"{'User' if m.get('sender') == 'user' else 'MecuAI'}: {m.get('text', '')}"
                            for m in history[-4:]
                        )
                        prompt = f"{full_rules}\n\nConversation so far:\n{transcript}\n\nUser: {prompt_to_send}\nMecuAI:"
                        stream = active_client.models.generate_content_stream(model=model_name, contents=prompt)
                    else:
                        stream = active_client.models.generate_content_stream(model=model_name, contents=contents, config=config)

                    sent_any = False
                    for chunk in stream:
                        if chunk and chunk.text:
                            if not sent_any:
                                yield f"data: {json.dumps({'meta': {'model': mode_cfg['label']}})}\n\n"
                                sent_any = True
                            yield f"data: {json.dumps({'chunk': chunk.text})}\n\n"

                    if sent_any:
                        yield f"data: {json.dumps({'done': True, 'ok': True})}\n\n"
                        return
                except Exception as e:
                    last_err = str(e)
                    mark_model_cooldown(model_name, last_err)
                    continue

        yield f"data: {json.dumps({'error': f'⚠️ High traffic right now — tap Send again! ({last_err[:70]})', 'ok': False})}\n\n"

    return Response(
        stream_with_context(generate()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"}
    )

@app.route("/ask", methods=["POST"])
def ask():
    data = request.json or {}
    user_msg, history, user_name, now_ist, mode_cfg, full_rules, config, contents, prompt_to_send, active_models = build_prompt_payload(data)

    instant = get_instant_reply(user_msg, user_name, now_ist, mode_cfg["label"])
    if instant:
        return jsonify({"reply": instant, "model_used": mode_cfg["label"], "ok": True})

    if not CLIENTS:
        return jsonify({"reply": "⚠️ Server API key missing.", "ok": False})

    client_pool = list(CLIENTS)
    random.shuffle(client_pool)

    last_err = ""
    for active_client in client_pool:
        for model_name in active_models:
            try:
                if model_name.startswith("gemma"):
                    transcript = "\n".join(
                        f"{'User' if m.get('sender') == 'user' else 'MecuAI'}: {m.get('text', '')}"
                        for m in history[-4:]
                    )
                    prompt = f"{full_rules}\n\nConversation so far:\n{transcript}\n\nUser: {prompt_to_send}\nMecuAI:"
                    res = active_client.models.generate_content(model=model_name, contents=prompt)
                else:
                    res = active_client.models.generate_content(model=model_name, contents=contents, config=config)

                if res and res.text:
                    return jsonify({"reply": res.text, "model_used": mode_cfg["label"], "ok": True})
            except Exception as e:
                last_err = str(e)
                mark_model_cooldown(model_name, last_err)
                continue

    return jsonify({"reply": f"⚠️ High traffic right now — tap Send again! ({last_err[:70]})", "ok": False})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
