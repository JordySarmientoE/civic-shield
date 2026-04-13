export function formatDate(dateString: string | null) {
  if (!dateString) {
    return "Fecha no disponible";
  }

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return "Fecha no disponible";
  }

  return new Intl.DateTimeFormat("es-PE", {
    dateStyle: "medium",
    timeStyle: "short"
  }).format(date);
}

export function startOfDay(date = new Date()) {
  const copy = new Date(date);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

export function differenceInDays(a: Date, b: Date) {
  const diffMs = Math.abs(a.getTime() - b.getTime());
  return Math.floor(diffMs / 86_400_000);
}
