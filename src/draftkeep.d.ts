/**
 * DraftKeep - 書きかけのフォームを自動で保存し、あとから戻せるライブラリ
 * SPDX-License-Identifier: BSD-3-Clause
 */

/** 保存した欄 1 つぶん: [name, 同名内の番号, 種類, 値, (チェックボックス・ラジオの value)] */
export type DraftField =
    | [name: string, index: number, kind: 'v', value: string]
    | [name: string, index: number, kind: 'c', checked: boolean, value: string]
    | [name: string, index: number, kind: 'm', values: string[]];

export interface Draft {
    /** 保存した時刻（ミリ秒） */
    at: number;
    fields: DraftField[];
}

export interface RestoreResult {
    /** 戻した下書きの保存時刻 */
    at: number;
    /** 画面に見つからず、戻せなかった欄の name */
    missing: string[];
}

export interface DraftKeepText {
    found: string;
    restore: string;
    older: string;
    discard: string;
    saved: string;
    failed: string;
    restored: string;
    label: string;
}

export interface DraftKeepOptions {
    /** 保存名。省略時は「URL のパス + form の id」 */
    key?: string;
    /** 利用者 ID。共有端末では必ず指定する */
    user?: string | number;
    /** 'local'（既定）または 'session' */
    storage?: 'local' | 'session';
    /** 保存期限。'30m' / '24h' / '7d' またはミリ秒 */
    ttl?: string | number;
    /** 'ask'（既定）/ 'auto' / 'manual' */
    restore?: 'ask' | 'auto' | 'manual';
    /** 'submit'（既定）/ 'success' */
    clear?: 'submit' | 'success';
    /** 未送信のまま離れるときに確認する */
    warn?: boolean;
    /** 保存しない欄の CSS セレクタ */
    exclude?: string;
    /** 入力が止まってから保存するまでのミリ秒（既定 600） */
    delay?: number;
    /** 表示の言語 'ja'（既定）/ 'en' */
    lang?: 'ja' | 'en' | string;
    /** 表示文言の一部を差し替える */
    text?: Partial<DraftKeepText>;
    /** false にすると確認バーの CSS を差し込まない */
    css?: boolean;
    /** CSP の nonce。省略時は draftkeep.js を読み込んだ script の nonce */
    nonce?: string;
    onSave?: (keeper: Keeper) => void;
    onRestore?: (result: RestoreResult, keeper: Keeper) => void;
    onBeforeRestore?: (fields: DraftField[], keeper: Keeper) => void;
    onError?: (error: unknown, keeper: Keeper) => void;
}

export interface GlobalConfig extends DraftKeepOptions {
    /** false にすると、読み込み時に form[data-draftkeep] を自動で探さない */
    autoInit?: boolean;
}

export interface Keeper {
    readonly form: HTMLFormElement;
    readonly options: Required<Pick<DraftKeepOptions, 'key' | 'storage' | 'restore' | 'clear' | 'warn' | 'exclude' | 'delay'>> & DraftKeepOptions & { user: string };
    /** 保存領域のキー */
    readonly key: string;
    /** 最後に保存した時刻 */
    readonly savedAt?: number;
    /** 今の入力を保存する */
    save(): boolean;
    /** 下書きを戻す。index は drafts() の番号（0 が最新） */
    restore(index?: number): RestoreResult | null;
    /** 戻せる下書きの一覧 */
    drafts(): Draft[];
    /** 戻せる下書きがあるか */
    hasDraft(): boolean;
    /** 前回の下書きを使わない */
    discard(): void;
    /** 下書きを消す（送信に成功したとき） */
    clear(): void;
    /** イベントの登録を外す */
    destroy(): void;
}

export interface DraftKeepStatic {
    readonly version: string;
    init(root?: ParentNode): Keeper[];
    mount(form: HTMLFormElement, options?: DraftKeepOptions): Keeper;
    get(form: string | HTMLFormElement): Keeper | null;
    /** 下書きを消す。user を省略すると全員ぶん */
    clearAll(user?: string | number): void;
    /** 期限切れの下書きを消す（読み込み時にも自動で行う） */
    sweep(): void;
    /** 日本語の表示文言（書き換えると全体の既定が変わる） */
    text: DraftKeepText;
    texts: Record<string, DraftKeepText>;
    ttlMs(value: string | number): number;
    clock(timestamp: number, now?: number): string;
}

declare const DraftKeep: DraftKeepStatic;
export default DraftKeep;

declare global {
    interface Window {
        DraftKeep: DraftKeepStatic;
        DRAFTKEEP_CONFIG?: GlobalConfig;
    }
    interface HTMLElementEventMap {
        'draftkeep:save': CustomEvent<{ at: number }>;
        'draftkeep:beforerestore': CustomEvent<{ fields: DraftField[]; at: number }>;
        'draftkeep:restore': CustomEvent<RestoreResult>;
        'draftkeep:discard': CustomEvent<{}>;
        'draftkeep:clear': CustomEvent<{}>;
        'draftkeep:error': CustomEvent<{ error: unknown }>;
    }
}
