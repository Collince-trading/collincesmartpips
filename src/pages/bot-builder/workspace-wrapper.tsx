import React from 'react';
import { observer } from 'mobx-react-lite';
import Flyout from '@/components/flyout';
import { botNotification } from '@/components/bot-notification/bot-notification';
import { useStore } from '@/hooks/useStore';
import { localize } from '@deriv-com/translations';
import StopBotModal from '../dashboard/stop-bot-modal';
import Toolbar from './toolbar';
import Toolbox from './toolbox';
import './workspace.scss';
import { acknowledgeSmartPipsBot, peekSmartPipsBot } from '../main/smartpips-bot-templates';

const WorkspaceWrapper = observer(() => {
    const { blockly_store, run_panel } = useStore();
    const { onMount, onUnmount, is_loading } = blockly_store;
    const { is_running } = run_panel;

    React.useEffect(() => {
        onMount();
        return () => {
            onUnmount();
        };
    }, [onMount, onUnmount]);

    React.useEffect(() => {
        const interval = window.setInterval(() => {
            const Blockly = window.Blockly;
            const workspace = Blockly?.derivWorkspace;
            if (!workspace || is_loading || is_running || workspace.isDragging?.()) return;

            const queued = peekSmartPipsBot();
            if (!queued) return;

            try {
                // Parse and validate before touching the user's current workspace.
                const xmlDom = Blockly.utils.xml.textToDom(queued.xml);
                const templateBlocks = Array.from(xmlDom.children).filter(
                    element => element.tagName.toLowerCase() === 'block'
                );
                if (templateBlocks.length === 0) {
                    throw new Error('The selected template does not contain any top-level Blockly blocks.');
                }

                const previousWorkspaceDom = Blockly.Xml.workspaceToDom(workspace);
                Blockly.Xml.clearWorkspaceAndLoadFromXml(xmlDom, workspace);

                const loadedTopBlocks = workspace.getTopBlocks(false);
                if (loadedTopBlocks.length !== templateBlocks.length) {
                    Blockly.Xml.clearWorkspaceAndLoadFromXml(previousWorkspaceDom, workspace);
                    throw new Error('Blockly did not load every top-level block in the selected template.');
                }

                workspace.cleanUp();
                workspace.clearUndo();
                workspace.strategy_to_load = queued.xml;
                workspace.current_strategy_id = Blockly.utils.idGenerator.genUid();
                acknowledgeSmartPipsBot(queued.requestId);
            } catch (error) {
                console.error('Unable to load SmartPips bot template:', error);
                acknowledgeSmartPipsBot(queued.requestId);
                botNotification(
                    localize('The bot template could not be loaded. Your existing workspace has been preserved. Please try loading it again.'),
                    undefined,
                    { type: 'error', autoClose: 9000 }
                );
            }
        }, 250);

        return () => window.clearInterval(interval);
    }, [is_loading, is_running]);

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
