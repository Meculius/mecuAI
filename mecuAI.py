import os
import random
from datetime import datetime, timezone, timedelta
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types
from mecuscript import MECUSCRIPT_RULES

load_dotenv()
app = Flask(__name__)
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

IST = timezone(timedelta(hours=5, minutes=30))

base_rules = """
You are MecuAI, a smart, witty, and helpful AI assistant.
Always reply in crisp, friendly, natural English (especially when greeted with 'hii' or 'hello').
Use clean Markdown formatting (bolding, bullet points, and fenced code blocks) when helpful.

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
- NEVER mention MecuSCRIPT unless the user explicitly asks you to write, fix, or explain MecuSCRIPT code.
"""

MODEL_MODES = {
    "cypro": {
        "label": "MecuBot Cypro",
        "pool": [
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemma-4-26b-it",
            "gemini-2.5-flash-lite"
        ],
        "style": "\nRESPONSE DEPTH (MecuBot Cypro): Keep answers concise, punchy, and short-to-medium length. Get straight to the point without long essays."
    },
    "pro": {
        "label": "MecuMeit Pro",
        "pool": [
            "gemma-4-31b-it",
            "gemma-4-26b-it",
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-3.6-flash"
        ],
        "style": "\nRESPONSE DEPTH (MecuMeit Pro): Provide mid-to-high depth answers with clear explanations, practical examples, and clean bullet structure."
    },
    "ultra": {
        "label": "MecuNrec ULTRA",
        "pool": [
            "gemma-4-31b-it",
            "gemma-4-26b-it",
            "gemini-3.6-flash",
            "gemini-3-flash",
            "gemini-2.5-flash"
        ],
        "style": "\nRESPONSE DEPTH (MecuNrec ULTRA): Deliver maximum depth, thoroughly researched, comprehensive, expert-level answers covering edge cases, reasoning, and clear takeaways."
    }
}

def get_instant_reply(raw_msg, user_name, now_ist, label):
    """Zero-API instant answers for common school demo prompts so 40+ kids never hit rate limits."""
    clean = raw_msg.lower().strip().rstrip("?!.")
    greet_name = f" {user_name}" if user_name else ""

    if clean in {"hi", "hii", "hiii", "hello", "hey", "helo", "namaste"}:
        return (
            f"Hey{greet_name}! 👋 Welcome to **MecuAI** — created by a 13-year-old tech enthusiast "
            f"**Devansh Tripathi** and the **Meculius Team**.\n\n"
            f"You're running **{label}**. Ask me anything — coding, science, math, or general knowledge!"
        )

    if any(k in clean for k in ["who created you", "who made you", "your creator", "kisne banaya"]):
        return (
            f"I was created by a 13-year-old tech enthusiast **Devansh Tripathi** and the **Meculius Team**! 🚀"
        )

    if clean in {"date", "today date", "todays date", "today's date", "what is today's date", "aaj ki date", "what is the date"}:
        return (
            f"Today is **{now_ist.strftime('%A, %d %B %Y')}** (Current time: **{now_ist.strftime('%I:%M %p IST')}**)."
        )

    return None

def wants_mecuscript(user_msg, history):
    """Activate MecuSCRIPT v3.1 rules whenever MecuSCRIPT or its presets are mentioned."""
    check_text = user_msg.lower()
    keywords = ["mecuscript", "mecu script", "mecu-script", "!mecu", "<creative>", "nariyal paani"]
    if any(k in check_text for k in keywords):
        return True
    if history:
        last_two = " ".join(m.get("text", "").lower() for m in history[-2:])
        if any(k in last_two for k in keywords):
            return True
    return False

def is_valid_mecuscript_reply(reply_text):
    """Reject hallucinated CONFIG/class/JS replies and enforce real MecuSCRIPT v3.1 tokens."""
    return ("!MECU" in reply_text) and ("MECU!" in reply_text) and ("<Creative>" in reply_text)

@app.route("/")
def home():
    return render_template("index.html")

@app.route("/ask", methods=["POST"])
def ask():
    data = request.json
    user_msg = data.get("message", "")
    history = data.get("history", [])
    msg_count = data.get("msg_count", 1)
    user_name = (data.get("user_name") or "").strip()
    selected_model = data.get("model", "pro")

    mode_cfg = MODEL_MODES.get(selected_model, MODEL_MODES["pro"])
    now_ist = datetime.now(IST)

    # 1. Check Zero-API Instant Demo Cache first
    instant = get_instant_reply(user_msg, user_name, now_ist, mode_cfg["label"])
    if instant:
        return jsonify({"reply": instant, "model_used": mode_cfg["label"]})

    date_str = now_ist.strftime("%A, %d %B %Y")
    time_str = now_ist.strftime("%I:%M %p IST")

    if user_name:
        name_rule = f"\nThe user's name is {user_name}. Naturally address them as {user_name} in your responses."
    else:
        name_rule = "\nThe user has not shared their name. Never assume or guess their name unless they tell you."

    is_mecu = wants_mecuscript(user_msg, history)
    mecu_addon = f"\n{MECUSCRIPT_RULES}" if is_mecu else ""

    full_rules = base_rules + mode_cfg["style"] + name_rule + mecu_addon
    config = types.GenerateContentConfig(
        system_instruction=full_rules,
        temperature=0.4 if is_mecu else 0.7
    )

    contents = []
    # Skip old polluted history if switching into MecuSCRIPT mode so fake syntax isn't copied
    recent_history = history[-6:] if is_mecu else history[-12:]
    for item in recent_history:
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

    if is_mecu:
        prompt_to_send += (
            "\n[STRICT REQUIREMENT: Write ONLY valid MecuSCRIPT v3.1 code starting with !MECU, "
            "using <Creative>...</Creative!> blocks and _Wonderful_, ending with <0CC> and MECU!. "
            "NEVER use CONFIG, EVENT, ACTION, class, import, or JS/Python syntax.]"
        )

    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=prompt_to_send)]
        )
    )

    if is_mecu:
        # Prioritize Gemini models for strict custom syntax adherence, with Gemma as backup
        candidate_models = [
            "gemini-3.5-flash-lite",
            "gemini-3.1-flash-lite",
            "gemini-3.6-flash",
            "gemini-2.5-flash",
            "gemma-4-31b-it",
            "gemma-4-26b-it"
        ]
    else:
        candidate_models = list(mode_cfg["pool"])
        random.shuffle(candidate_models)
        for fallback in ["gemma-4-31b-it", "gemma-4-26b-it", "gemini-3.5-flash-lite"]:
            if fallback not in candidate_models:
                candidate_models.append(fallback)

    last_err = ""
    for model_name in candidate_models:
        try:
            if model_name.startswith("gemma"):
                prompt = f"{full_rules}\n\nUser: {prompt_to_send}\nMecuAI:"
                res = client.models.generate_content(model=model_name, contents=prompt)
            else:
                res = client.models.generate_content(model=model_name, contents=contents, config=config)

            if res and res.text:
                # Enforce MecuSCRIPT v3.1 syntax check before returning
                if is_mecu and not is_valid_mecuscript_reply(res.text):
                    last_err = "Invalid MecuSCRIPT syntax generated, retrying..."
                    continue
                return jsonify({"reply": res.text, "model_used": mode_cfg["label"]})
        except Exception as e:
            last_err = str(e)
            continue

    return jsonify({"reply": f"⚠️ Servers are super busy right now! Please retry in 5 seconds. ({last_err[:60]})"})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
