/**
 * @file dataset/lib/mail.js
 *
 * Reads mail the app sent from the mail catcher's HTTP API: Mailpit (this
 * repo's catcher, `/api/v1/...`) or Sendria (pkp's CI, `/api/messages/`),
 * told apart by how MAIL_URL answers. Read-only: nothing is deleted, so a
 * catcher shared with other installs keeps its mail; a message is matched
 * by recipient, time and content (the invitation's link carries this
 * install's address), never by position.
 */
'use strict';

class MailCatcher {
    constructor(url) {
        this.url = url.replace(/\/+$/, '');
        this.kind = null;
    }

    async getJson(path) {
        const res = await fetch(`${this.url}${path}`, {
            headers: {Accept: 'application/json'},
        });
        if (!res.ok) throw new Error(`mail catcher ${this.url}${path}: HTTP ${res.status}`);
        return res.json();
    }

    async getText(path) {
        const res = await fetch(`${this.url}${path}`);
        if (!res.ok) throw new Error(`mail catcher ${this.url}${path}: HTTP ${res.status}`);
        return res.text();
    }

    /** Mailpit answers /api/v1/info with its version; Sendria answers /api/messages/ with {code: "OK"}. */
    async detect() {
        if (this.kind) return this.kind;
        try {
            const info = await this.getJson('/api/v1/info');
            if (info && info.Version) return (this.kind = 'mailpit');
        } catch {
            // not Mailpit
        }
        try {
            const list = await this.getJson('/api/messages/');
            if (list && list.code === 'OK') return (this.kind = 'sendria');
        } catch {
            // not Sendria
        }
        throw new Error(`MAIL_URL ${this.url} answers neither as Mailpit (/api/v1/info) nor as Sendria (/api/messages/)`);
    }

    /** Messages to `to` created at or after `since` (ms), newest first: [{id, created, subject, html()}]. */
    async list(to, since) {
        const kind = await this.detect();
        const address = to.toLowerCase();
        if (kind === 'mailpit') {
            const found = await this.getJson(`/api/v1/search?limit=50&query=${encodeURIComponent(`to:"${to}"`)}`);
            return (found.messages || [])
                .filter((m) => Date.parse(m.Created) >= since && (m.To || []).some((r) => r.Address.toLowerCase() === address))
                .map((m) => ({
                    id: m.ID,
                    created: Date.parse(m.Created),
                    subject: m.Subject,
                    html: async () => {
                        const full = await this.getJson(`/api/v1/message/${m.ID}`);
                        return full.HTML || full.Text || '';
                    },
                }));
        }
        const all = await this.getJson('/api/messages/');
        return (all.data || [])
            .map((m) => ({
                ...m,
                createdMs: Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(m.created_at) ? m.created_at : `${m.created_at}Z`),
            }))
            .filter((m) => m.createdMs >= since - 1000 && (m.recipients_envelope || []).some((r) => r.toLowerCase() === address))
            .sort((a, b) => b.id - a.id)
            .map((m) => ({
                id: m.id,
                created: m.createdMs,
                subject: m.subject,
                html: () => this.getText(`/api/messages/${m.id}.html`),
            }));
    }

    /**
     * Wait for a message to `to` sent since `since` whose HTML matches `pattern`
     * (queued mail goes out when the app's job runner gets to it); returns the
     * pattern's match on the newest such message.
     * @param {{to: string, since: number, pattern: RegExp, timeoutMs?: number}} options
     */
    async waitFor({to, since, pattern, timeoutMs = 30_000}) {
        const deadline = Date.now() + timeoutMs;
        for (;;) {
            for (const m of await this.list(to, since)) {
                const match = (await m.html()).replace(/&amp;/g, '&').match(pattern);
                if (match) return match;
            }
            if (Date.now() > deadline) {
                throw new Error(`no mail to ${to} matching ${pattern} at ${this.url} within ${timeoutMs / 1000} s`);
            }
            await new Promise((r) => setTimeout(r, 200));
        }
    }
}

module.exports = {MailCatcher};
