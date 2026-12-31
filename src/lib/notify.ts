export async function sendNtfyNotification(params: {
  topic: string;
  title: string;
  message: string;
  priority?: 'default' | 'high' | 'urgent';
  tags?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const cleanTopic = params.topic.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanTopic) return { ok: false, error: 'Topic ntfy vide' };

  const priorityMap: Record<string, number> = {
    default: 3,
    high: 4,
    urgent: 5,
  };

  try {
    const res = await fetch('https://ntfy.sh/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        topic: cleanTopic,
        title: params.title,
        message: params.message,
        priority: priorityMap[params.priority || 'high'] ?? 4,
        tags: (params.tags || 'pizza')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
      }),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => '');
      return { ok: false, error: `HTTP ${res.status}${txt ? `: ${txt.slice(0, 120)}` : ''}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erreur réseau' };
  }
}

export function formatPhoneForWhatsApp(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0') && digits.length === 10) {
    return `33${digits.slice(1)}`;
  }
  if (digits.startsWith('33')) return digits;
  return digits;
}
