import React from 'react';
import { observer } from 'mobx-react-lite';
import Flyout from '@/components/flyout';
import { useStore } from '@/hooks/useStore';
import { load, save_types } from '@/external/bot-skeleton';
import StopBotModal from '../dashboard/stop-bot-modal';
import Toolbar from './toolbar';
import Toolbox from './toolbox';
import './workspace.scss';
import { acknowledgeSmartPipsBot, peekSmartPipsBot } from '../main/smartpips-bot-templates';

const WorkspaceWrapper = observer(() => {
    const { blockly_store } = useStore();
    const { onMount, onUnmount, is_loading } = blockly_store;
    const loadingRequest = React.useRef<number | null>(null);

    React.useEffect(() => {
        onMount();
        return () => {
            onUnmount();
        };
    }, []);

    React.useEffect(() => {
        const interval = window.setInterval(async () => {
            const workspace = window.Blockly?.derivWorkspace;
            if (!workspace || is_loading || loadingRequest.current !== null) return;

            const queued = peekSmartPipsBot();
            if (!queued) return;

            const strategyId = window.Blockly.utils.idGenerator.genUid();
            loadingRequest.current = queued.requestId;

            try {
                // Use Deriv's normal loader so XML is parsed, converted, checked
                // against registered Blockly blocks, and loaded with the same
                // lifecycle as strategies imported through the Load Strategy UI.
                const result = await load({
                    block_string: queued.xml,
                    drop_event: {},
                    file_name: queued.name,
                    strategy_id: strategyId,
                    from: save_types.UNSAVED,
                    workspace,
                    showIncompatibleStrategyDialog: false,
                    show_snackbar: false,
                });

                if (result?.error) {
                    acknowledgeSmartPipsBot(queued.requestId);
                    return;
                }

                const topLevelTypes = new Set(workspace.getTopBlocks(false).map(block => block.type));
                const hasExpectedBlocks =
                    topLevelTypes.has('trade_definition') &&
                    topLevelTypes.has('before_purchase') &&
                    topLevelTypes.has('after_purchase');

                if (workspace.current_strategy_id === strategyId && hasExpectedBlocks) {
                    workspace.strategy_to_load = queued.xml;
                    acknowledgeSmartPipsBot(queued.requestId);
                } else {
                    // The native loader may return without loading if its store
                    // is not ready yet. Keep the request queued for the next poll.
                    console.warn('SmartPips template is waiting for the Blockly workspace to finish loading.');
                }
            } catch (error) {
                console.error('Unable to load SmartPips bot template:', error);
                acknowledgeSmartPipsBot(queued.requestId);
            } finally {
                loadingRequest.current = null;
            }
        }, 250);

        return () => window.clearInterval(interval);
    }, [is_loading]);

    if (is_loading) return null;

    if (window.Blockly?.derivWorkspace)
        return (
            <React.Fragment>
                <Toolbox />
                <Toolbar />
                <Flyout />
                <StopBotModal />
            </React.Fragment>
        );

    return null;
});

export default WorkspaceWrapper;
