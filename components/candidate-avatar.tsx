type CandidateAvatarProps = {
  name: string;
  photoUrl?: string | null;
  size?: "sm" | "md" | "lg";
};

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function CandidateAvatar({ name, photoUrl, size = "md" }: CandidateAvatarProps) {
  const initials = getInitials(name);

  if (photoUrl) {
    return <img alt={name} className={`candidate-avatar candidate-avatar-${size}`} src={photoUrl} />;
  }

  return (
    <div className={`candidate-avatar candidate-avatar-${size} candidate-avatar-fallback`} aria-label={name} role="img">
      <span>{initials}</span>
    </div>
  );
}
