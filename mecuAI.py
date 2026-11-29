import os
from datetime import datetime, timezone, timedelta
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types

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
"""

MODEL_MODES = {
    "cypro": {
        "label": "MecuBot Cypro",
        "primary": "gemini-3.5-flash-lite",
        "backup": "gemma-4-31b-it",
        "style": "\nRESPONSE DEPTH (MecuBot Cypro): Keep answers concise, punchy, and short-to-medium length. Get straight to the point without long essays."
    },
    "pro": {
        "label": "MecuMeit Pro",
        "primary": "gemini-3.5-flash-lite",
        "backup": "gemma-4-31b-it",
        "style": "\nRESPONSE DEPTH (MecuMeit Pro): Provide mid-to-high depth answers with clear explanations, practical examples, and clean bullet structure."
    },
    "ultra": {
        "label": "MecuNrec ULTRA",
        "primary": "gemma-4-31b-it",
        "backup": "gemini-3.5-flash-lite",
        "style": "\nRESPONSE DEPTH (MecuNrec ULTRA): Deliver maximum depth, thoroughly researched, comprehensive, expert-level answers covering edge cases, reasoning, and clear takeaways."
    }
}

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
    for item in history[-14:]:
        role = "user" if item.get("sender") == "user" else "model"
        contents.append(
            types.Content(
                role=role,
                parts=[types.Part.from_text(text=item.get("text", ""))]
            )
        )

    # Inject live IST date & time directly inside the active user message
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

    def call_model(model_name):
        if model_name.startswith("gemma"):
            transcript = "\n".join(
                f"{'User' if m.get('sender') == 'user' else 'MecuAI'}: {m.get('text', '')}"
                for m in history[-10:]
            )
            prompt = f"{full_rules}\n\nConversation so far:\n{transcript}\n\nUser: {prompt_to_send}\nMecuAI:"
            return client.models.generate_content(model=model_name, contents=prompt)
        return client.models.generate_content(model=model_name, contents=contents, config=config)

    try:
        res = call_model(mode_cfg["primary"])
        return jsonify({"reply": res.text, "model_used": mode_cfg["label"]})
    except Exception:
        try:
            backup = call_model(mode_cfg["backup"])
            return jsonify({"reply": backup.text, "model_used": mode_cfg["label"]})
        except Exception as e:
            return jsonify({"reply": f"⚠️ Error bro: {str(e)}"})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
