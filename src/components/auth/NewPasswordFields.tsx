// src/components/auth/NewPasswordFields.tsx
// "New password" with live rule checklist, plus "confirm password".
import PasswordField from "@/components/auth/PasswordField";
import PasswordChecklist from "@/components/auth/PasswordChecklist";

interface NewPasswordFieldsProps {
  password: string;
  onPasswordChange: (value: string) => void;
  confirm: string;
  onConfirmChange: (value: string) => void;
  mismatch: boolean;
  /** Server-side error for the new password, if any. */
  error?: string;
  label?: string;
}

export default function NewPasswordFields({
  password,
  onPasswordChange,
  confirm,
  onConfirmChange,
  mismatch,
  error,
  label = "New Password",
}: NewPasswordFieldsProps) {
  return (
    <>
      <PasswordField
        label={label}
        value={password}
        onChange={(e) => onPasswordChange(e.target.value)}
        placeholder="Choose a strong password"
        autoComplete="new-password"
        maxLength={128}
        required
        error={error}
        hint={<PasswordChecklist password={password} />}
      />
      <PasswordField
        label="Confirm Password"
        value={confirm}
        onChange={(e) => onConfirmChange(e.target.value)}
        placeholder="Type it again"
        autoComplete="new-password"
        maxLength={128}
        required
        error={mismatch ? "Passwords don't match" : undefined}
      />
    </>
  );
}
