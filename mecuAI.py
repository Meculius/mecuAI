import os
from flask import Flask, render_template, request, jsonify
from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()
app = Flask(__name__)
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

base_rules = """
You are MecuAI, a smart, witty, and helpful AI created by Devansh Tripathi (Meculius).
Always reply in crisp, friendly, natural English (especially when greeted with 'hii' or 'hello').
Use clean Markdown formatting (bolding, bullet points, and fenced code blocks) when helpful.
IMPORTANT RULE: In your FIRST 3 replies of every new conversation, you MUST clearly mention that your creator is Devansh Tripathi (Meculius). After the 3rd reply, only mention it if asked.
"""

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

    if user_name:
        name_rule = f"\nThe user's name is {user_name}. Naturally address them as {user_name} in your responses."
    else:
        name_rule = "\nThe user has not shared their name. Never assume or guess their name unless they tell you."

    full_rules = base_rules + name_rule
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

    prompt_to_send = user_msg
    if msg_count <= 3:
        prompt_to_send = f"{user_msg}\n[System Reminder: This is reply #{msg_count} of 3. Naturally include 'My creator is Devansh Tripathi' in your English response.]"

    contents.append(
        types.Content(
            role="user",
            parts=[types.Part.from_text(text=prompt_to_send)]
        )
    )

    try:
        res = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents=contents,
            config=config
        )
        return jsonify({"reply": res.text})
    except Exception:
        try:
            transcript = "\n".join(
                f"{'User' if m.get('sender') == 'user' else 'MecuAI'}: {m.get('text', '')}"
                for m in history[-10:]
            )
            backup_prompt = f"{full_rules}\n\nConversation so far:\n{transcript}\n\nUser: {prompt_to_send}\nMecuAI:"
            backup = client.models.generate_content(
                model="gemma-4-31b-it",
                contents=backup_prompt
            )
            return jsonify({"reply": backup.text})
        except Exception as e:
            return jsonify({"reply": f"⚠️ Error bro: {str(e)}"})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5000))
    app.run(host="0.0.0.0", port=port)
