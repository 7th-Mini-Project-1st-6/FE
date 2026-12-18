"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { Avatar, Button, Modal } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useUpdateMe } from "../hooks/useUpdateMe";
import { NICKNAME_MAX, validateNickname, type CurrentUser } from "../types";

type Props = {
  user: CurrentUser;
  onClose: () => void;
};

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

function readAsDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * 닉네임 · 프로필 이미지 수정.
 * TODO(백엔드): 이미지는 지금 data URL로 보낸다. 파일 저장소가 생기면 업로드 후 URL만 보내도록 바꾼다.
 */
export function ProfileEditModal({ user, onClose }: Props) {
  const initialNickname = user.nickname ?? "";
  const [nickname, setNickname] = useState<string>(initialNickname);
  const [image, setImage] = useState(user.profileImageUrl);
  const [imageError, setImageError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const update = useUpdateMe();

  const safeNickname = nickname ?? "";
  const trimmedNickname = safeNickname.trim();
  const nicknameError = validateNickname(safeNickname);
  const changed = trimmedNickname !== initialNickname.trim() || image !== user.profileImageUrl;

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) return setImageError("이미지 파일만 올릴 수 있어요.");
    if (file.size > MAX_IMAGE_BYTES) return setImageError("이미지는 2MB 이하로 올려 주세요.");
    setImageError(null);
    setImage(await readAsDataUrl(file));
  }

  function handleSave() {
    setTouched(true);
    if (nicknameError || !changed) return;
    update.mutate(
      {
        ...(trimmedNickname !== initialNickname.trim() && { nickname: trimmedNickname }),
        ...(image !== user.profileImageUrl && { profileImageUrl: image }),
      },
      { onSuccess: onClose },
    );
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="프로필 수정"
      footer={
        <Button
          size="lg"
          block
          onClick={handleSave}
          disabled={!changed || update.isPending || (touched && !!nicknameError)}
        >
          {update.isPending ? "저장 중…" : "저장하기"}
        </Button>
      }
    >
      <div className="space-y-6 px-5 py-6">
        <div className="flex flex-col items-center gap-3">
          <Avatar src={image} alt={`${trimmedNickname || "회원"} 프로필 이미지`} size={88} />
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
              사진 변경
            </Button>
            {image && (
              <Button variant="ghost" size="sm" onClick={() => setImage(null)}>
                기본 이미지로
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            onChange={handleFile}
            className="hidden"
            aria-label="프로필 이미지 선택"
          />
          {imageError && <p className="text-danger text-xs">{imageError}</p>}
        </div>

        <label className="block">
          <span className="mb-2 flex justify-between text-sm font-semibold">
            닉네임
            <span className="text-sub font-normal tabular-nums">
              {trimmedNickname.length} / {NICKNAME_MAX}
            </span>
          </span>
          <input
            value={safeNickname}
            onChange={(e) => setNickname(e.target.value)}
            onBlur={() => setTouched(true)}
            maxLength={NICKNAME_MAX + 4}
            aria-invalid={touched && !!nicknameError}
            className={cn(
              "bg-bg h-11 w-full rounded-lg border px-3 text-sm outline-none",
              touched && nicknameError ? "border-danger" : "border-border focus:border-accent",
            )}
          />
          <p className={cn("mt-2 text-xs", touched && nicknameError ? "text-danger" : "text-sub")}>
            {touched && nicknameError ? nicknameError : "한글, 영문, 숫자, 밑줄(_)로 2~12자"}
          </p>
        </label>

        {update.isError && <p className="text-danger text-sm">{update.error.message}</p>}
      </div>
    </Modal>
  );
}