
from pathlib import Path
from dotenv import load_dotenv
from google import genai
import os

env_path = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=env_path, override=True)

api_key = os.getenv("GEMINI_API_KEY")

print("ENV file found:", env_path.exists())
print("Gemini API key loaded:", bool(api_key))

if not api_key:
    print("ERROR: GEMINI_API_KEY not found.")
else:
    try:
        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model="gemini-3.5-flash-lite",
            contents="Reply exactly: NOVA AI Gemini connection successful!"
        )

        print("SUCCESS!")
        print(response.text)

    except Exception as error:
        print("API ERROR:", type(error).__name__)
        print(str(error))
