export async function sendNtfyNotification(params: {
  topic: string;
  title: string;
  message: string;
  priority?: 'default' | 'high' | 'urgent';
  tags?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const cleanTopic = params.topic.trim().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!cleanTopic) return { ok: false, error: 'Topic ntfy vide' };

  try {
    const res = await fetch(`https://ntfy.sh/${cleanTopic}`, {
      method: 'POST',
      headers: {
        Title: params.title,
        Priority: params.priority || 'high',
        Tags: params.tags || 'pizza',
      },
      body: params.message,
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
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
