import {
    acknowledgeSmartPipsBot,
    peekSmartPipsBot,
    queueSmartPipsBot,
} from '../smartpips-bot-templates';

describe('SmartPips bot templates', () => {
    afterEach(() => {
        const pending = peekSmartPipsBot();
        if (pending) acknowledgeSmartPipsBot(pending.requestId);
    });

    it.each(['alpha-over-under', 'bot11-even-odd', 'scanner-matches-differs'] as const)(
        'provides valid Blockly XML for %s',
        key => {
            const requestId = queueSmartPipsBot(key);
            const template = peekSmartPipsBot();

            expect(template?.requestId).toBe(requestId);
            expect(template?.xml).toBeTruthy();

            const document = new DOMParser().parseFromString(template!.xml, 'application/xml');
            expect(document.querySelector('parsererror')).toBeNull();
            expect(Array.from(document.documentElement.children).filter(node => node.tagName === 'block')).toHaveLength(3);
            expect(document.querySelector('block[type="trade"]')).not.toBeNull();
            expect(document.querySelector('block[type="before_purchase"]')).not.toBeNull();
            expect(document.querySelector('block[type="after_purchase"]')).not.toBeNull();
            const startup = document.querySelector('block[type="trade"] > statement[name="INITIALIZATION"]');
            expect(startup).not.toBeNull();
            const startupSettings = Array.from(startup?.querySelectorAll('block[type="variables_set"] > field[name="VAR"]') ?? []).map(field => field.textContent);
            expect(startupSettings).toEqual(['Martingale multiplier', 'Stake', 'Stop loss', 'Take profit']);
            const defaults = Array.from(startup?.querySelectorAll('block[type="variables_set"] > value[name="VALUE"] > block[type="math_number"] > field[name="NUM"]') ?? []).map(field => field.textContent);
            expect(defaults).toEqual(['2', '0.35', '5', '5']);
            expect(document.querySelector('block[type="market"] value[name="AMOUNT"] block[type="variables_get"] field[name="VAR"]')?.textContent).toBe('Stake');
        }
    );

    it('keeps a template queued until the matching request is acknowledged', () => {
        const requestId = queueSmartPipsBot('alpha-over-under');

        expect(peekSmartPipsBot()?.requestId).toBe(requestId);
        acknowledgeSmartPipsBot(requestId + 1);
        expect(peekSmartPipsBot()?.requestId).toBe(requestId);

        acknowledgeSmartPipsBot(requestId);
        expect(peekSmartPipsBot()).toBeNull();
    });

    it('replaces an older pending request when a different bot is selected', () => {
        queueSmartPipsBot('alpha-over-under');
        const nextRequestId = queueSmartPipsBot('bot11-even-odd');

        expect(peekSmartPipsBot()?.key).toBe('bot11-even-odd');
        expect(peekSmartPipsBot()?.requestId).toBe(nextRequestId);
    });
});
