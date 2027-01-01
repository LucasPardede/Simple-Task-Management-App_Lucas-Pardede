from datetime import date

from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)

    @field_validator("message")
    @classmethod
    def validate_message_not_blank(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Pesan pertanyaan tidak boleh kosong.")
        return cleaned


class ChatResponse(BaseModel):
    reply: str
    referenced_date: date
    total_tasks: int
