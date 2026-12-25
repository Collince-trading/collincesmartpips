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
            expect(startup?.querySelectorAll('block[type="variables_set"]')).toHaveLength(4);
            for (const setting of ['Martingale multiplier', 'Stake', 'Stop loss', 'Take profit']) {
                expect(startup?.querySelector(`field[name="VAR"]`).textContent).toBe(setting);
                if (setting !== 'Take profit') {
                    const nextSetting = startup?.querySelector(`block[type="variables_set"] field[name="VAR"]`);
                    expect(nextSetting).not.toBeNull();
                }
            }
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
