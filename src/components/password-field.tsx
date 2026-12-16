"use client";
import { useI18n } from "@/components/locale";

import { useId, useState } from "react";

export function PasswordField({
  name,
  label,
  isNew,
}: {
  name: string;
  label: string;
  isNew: boolean;
}) {
  const { t } = useI18n();
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="password-field">
      <label htmlFor={id}>{label}</label>
      <div className="password-control">
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={isNew ? "new-password" : "current-password"}
          minLength={isNew ? 10 : undefined}
          maxLength={72}
          required
          aria-describedby={isNew ? `${id}-hint` : undefined}
          aria-invalid={error ? true : undefined}
          onChange={({ currentTarget }) => {
            const tooLong = new TextEncoder().encode(currentTarget.value).length > 72;
            const message = tooLong ? t("Mật khẩu vượt quá 72 byte. Hãy rút ngắn mật khẩu.") : "";
            currentTarget.setCustomValidity(message);
            setError(message);
          }}
        />
        <button
          type="button"
          className="book password-toggle"
          onClick={() => setVisible(!visible)}
          aria-controls={id}
          aria-pressed={visible}
          aria-label={t("Hiển thị {v1}", { v1: label.toLowerCase() })}
        >
          {visible ? t("Ẩn") : t("Hiện")}
        </button>
      </div>
      {isNew && <small id={`${id}-hint`}>{t("Tối thiểu 10 ký tự, tối đa 72 byte.")}</small>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
