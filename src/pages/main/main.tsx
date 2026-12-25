// @ts-nocheck — vendored bot code with known upstream type gaps; see AGENTS.md
import React, { lazy, Suspense, useEffect, useState } from 'react';
import classNames from 'classnames';
import { observer } from 'mobx-react-lite';
import { useLocation, useNavigate } from 'react-router';
import ChunkLoader from '@/components/loader/chunk-loader';
import { generateOAuthURL } from '@/components/shared';
import DesktopWrapper from '@/components/shared_ui/desktop-wrapper';
import Dialog from '@/components/shared_ui/dialog';
import MobileWrapper from '@/components/shared_ui/mobile-wrapper';
import Tabs from '@/components/shared_ui/tabs/tabs';
import TradeTypeConfirmationModal from '@/components/trade-type-confirmation-modal';
import TradingViewModal from '@/components/trading-view-chart/trading-view-modal';
import { DBOT_TABS, TAB_IDS } from '@/constants/bot-contents';
import { api_base, updateWorkspaceName } from '@/external/bot-skeleton';
import { CONNECTION_STATUS } from '@/external/bot-skeleton/services/api/observables/connection-status-stream';
import { isDbotRTL } from '@/external/bot-skeleton/utils/workspace';
import { useApiBase } from '@/hooks/useApiBase';
import { useStore } from '@/hooks/useStore';
import {
    disableUrlParameterApplication,
    enableUrlParameterApplication,
    setupTradeTypeChangeListener,
} from '@/utils/blockly-url-param-handler';
import {
    checkAndShowTradeTypeModal,
    getModalState,
    handleTradeTypeCancel,
    handleTradeTypeConfirm,
    resetUrlParamProcessing,
    setModalStateChangeCallback,
} from '@/utils/trade-type-modal-handler';
import {
    LabelPairedChartLineCaptionRegularIcon,
    LabelPairedObjectsColumnCaptionRegularIcon,
    LabelPairedPuzzlePieceTwoCaptionBoldIcon,
} from '@deriv/quill-icons/LabelPaired';
import { LegacyGuide1pxIcon } from '@deriv/quill-icons/Legacy';
import { Localize, localize } from '@deriv-com/translations';
import { useDevice } from '@deriv-com/ui';
import RunPanel from '../../components/run-panel';
import ChartModal from '../chart/chart-modal';
import Dashboard from '../dashboard';
import RunStrategy from '../dashboard/run-strategy';
import { Icon } from '@/utils/tmp/dummy';
import './main.scss';
import { queueSmartPipsBot } from './smartpips-bot-templates';

const ChartWrapper = lazy(() => import('../chart/chart-wrapper'));
const Tutorial = lazy(() => import('../tutorials'));
const AnalysisTool = lazy(() => import('../analysis-tool'));


const SmartPipsTradingBots = ({ handleTabChange }: { handleTabChange: (index: number) => void }) => {
    const { quick_strategy } = useStore();
    const [category, setCategory] = useState('Free Bots');
    const [search, setSearch] = useState('');
    const [selectedBot, setSelectedBot] = useState<string | null>(null);
    const categories = ['Free Bots', 'Scalper Bots', 'SpeedBots', 'Calculator', 'Strategies'];
    const bots = [
        { title: 'Alpha Version 2026 Edition', category: 'Free Bots', description: 'Digit Over/Under template on R_100 with a 5 barrier and low fixed stake.', premium: false, template: 'alpha-over-under' },
        { title: 'AI SIGNAL SCANNER', category: 'Free Bots', description: 'Matches/Differs template for digit 7; a rule-based scanner, not predictive AI.', premium: false, template: 'scanner-matches-differs' },
        { title: 'Binary Expert V6 pro', category: 'Free Bots', description: 'Digit-contract strategy preview with configurable rules and trade limits.', premium: true },
        { title: 'SMARTPIPS BOT11', category: 'Free Bots', description: 'Even/Odd starter template on R_100 with a fixed low stake.', premium: false, template: 'bot11-even-odd' },
        { title: 'SmartPips AI Version 2026', category: 'Free Bots', description: 'Digit analysis and strategy helper preview, built around Deriv digit contracts.', premium: true },
        { title: 'Dp Entry point Bot V1', category: 'Free Bots', description: 'Entry-condition template for digit trading with configurable limits.', premium: true },
        { title: 'Even Odd Precision', category: 'Scalper Bots', description: 'Even/Odd digit-contract template with stake and session controls.', premium: false },
        { title: 'Over Under Edge', category: 'Scalper Bots', description: 'Over/Under digit strategy template with adjustable barrier and limits.', premium: false },
        { title: 'Matches Differs Pro', category: 'Scalper Bots', description: 'Matches/Differs digit-contract template for demo testing.', premium: false },
        { title: 'Quick Digit Scalper', category: 'Scalper Bots', description: 'Short-session digit strategy template with configurable entry conditions.', premium: false },
        { title: 'Speed Even/Odd', category: 'SpeedBots', description: 'Fast setup for Even/Odd digit contracts with configurable trade caps.', premium: false },
        { title: 'Speed Over/Under', category: 'SpeedBots', description: 'Quick Over/Under digit template with risk limits.', premium: false },
        { title: 'Speed Matches/Differs', category: 'SpeedBots', description: 'Rapid configuration for Matches/Differs digit contracts.', premium: false },
        { title: 'Digit Stake Calculator', category: 'Calculator', description: 'Open the risk calculator to estimate stake budget and trade exposure.', premium: false, calculator: true },
        { title: 'Digit Strategy Library', category: 'Strategies', description: 'Browse and compare digit strategy concepts before testing them.', premium: false },
        { title: 'Last Digit Frequency', category: 'Strategies', description: 'Explore last-digit frequency and distribution from the analysis tool.', premium: false },
    ];
    const visibleBots = bots.filter(bot => (category === 'Strategies' ? bot.category === 'Strategies' : bot.category === category) && (bot.title.toLowerCase().includes(search.trim().toLowerCase()) || bot.description.toLowerCase().includes(search.trim().toLowerCase())));
    return <div className='smartpips-bots-page'>
        <nav className='smartpips-bots-categories' aria-label='Trading bot categories'>
            {categories.map(item => <button type='button' key={item} className={category === item ? 'smartpips-bots-category smartpips-bots-category--active' : 'smartpips-bots-category'} onClick={() => { setCategory(item); setSelectedBot(null); }}>
                <span className='smartpips-bots-category__icon' aria-hidden='true'>{item === 'Free Bots' ? '♙' : item === 'Scalper Bots' ? '♟' : item === 'SpeedBots' ? '🚀' : item === 'Calculator' ? '▦' : '♧'}</span>{item}
            </button>)}
        </nav>
        <section className='smartpips-bots-library'>
            <div className='smartpips-bots-search'>
                <input type='search' value={search} onChange={event => setSearch(event.target.value)} placeholder='Search bots...' aria-label='Search bots' />
            </div>
            {selectedBot && <div className='smartpips-bots-selected' role='status'>
                <strong>{selectedBot}</strong> Load requested. The template will appear in Bot Builder when the workspace is ready. Review the settings before running it.
                <button type='button' onClick={() => handleTabChange(1)}>Open Bot Builder</button>
                <button type='button' className='smartpips-bots-selected__dismiss' onClick={() => setSelectedBot(null)} aria-label='Dismiss selected bot notice'>×</button>
            </div>}
            <div className='smartpips-bots-grid'>
                {visibleBots.map(bot => <article className='smartpips-bot-card' key={bot.title}>
                    {bot.premium && <span className='smartpips-bot-card__premium'>PREMIUM</span>}
                    <div className='smartpips-bot-card__heading'>
                        <span className='smartpips-bot-card__robot' aria-hidden='true'>🤖</span>
                        <h3>{bot.title}</h3>
                    </div>
                    <div className='smartpips-bot-card__rating' aria-label='5 out of 5 stars'>★★★★★</div>
                    <p className='smartpips-bot-card__description'>{bot.description}</p>
                    <button type='button' className='smartpips-bot-card__load' onClick={() => { if (bot.calculator) { handleTabChange(9); return; } if (bot.template) { quick_strategy.setFormVisibility(false); queueSmartPipsBot(bot.template); setSelectedBot(bot.title); handleTabChange(1); } else { setSelectedBot(bot.title); } }}>{bot.calculator ? 'OPEN CALCULATOR' : bot.template ? 'LOAD BOT' : bot.premium ? 'LOAD PREMIUM BOT' : 'LOAD BOT'}</button>
                </article>)}
                {visibleBots.length === 0 && <div className='smartpips-bots-empty'>No bots found for this category and search.</div>}
            </div>
        </section>
    </div>;
};

const SmartPipsFeatureTab = ({ feature, handleTabChange }: { feature: 'free-bots' | 'risk-calculator' | 'account' | 'history'; handleTabChange: (index: number) => void }) => {
    const [capital, setCapital] = useState('100');
    const [riskPercent, setRiskPercent] = useState('2');
    const [stake, setStake] = useState('1');
    const balance = Math.max(0, Number(capital) || 0);
    const risk = Math.min(100, Math.max(0, Number(riskPercent) || 0));
    const stakeValue = Math.max(0, Number(stake) || 0);
    const budget = balance * risk / 100;
    const entries = stakeValue > 0 ? Math.floor(budget / stakeValue) : 0;
    const panel: React.CSSProperties = { maxWidth: 1100, margin: '24px auto', padding: 24, color: 'var(--text-general)', border: '1px solid var(--border-normal)', borderRadius: 14 };
    if (feature === 'free-bots') return <SmartPipsTradingBots handleTabChange={handleTabChange} />;
    if (feature === 'risk-calculator') return <section style={panel}>
        <h2>Risk Calculator</h2><p>Estimate a risk budget before trading. This is a planning aid, not a prediction or guarantee of safety.</p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
            <label>Account balance<input style={{ display: 'block', width: '100%', marginTop: 8 }} type='number' min='0' step='any' value={capital} onChange={e => setCapital(e.target.value)} /></label>
            <label>Risk limit (%)<input style={{ display: 'block', width: '100%', marginTop: 8 }} type='number' min='0' max='100' step='0.1' value={riskPercent} onChange={e => setRiskPercent(e.target.value)} /></label>
            <label>Stake per trade<input style={{ display: 'block', width: '100%', marginTop: 8 }} type='number' min='0' step='any' value={stake} onChange={e => setStake(e.target.value)} /></label>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 30, marginTop: 22 }}><div><small>Risk budget</small><h2>{budget.toFixed(2)}</h2></div><div><small>Stake-sized entries within budget</small><h2>{entries}</h2></div></div>
    </section>;
    if (feature === 'account') return <section style={panel}>
        <h2>Account Management</h2><p>Use the account selector in the app header to switch between your available Deriv accounts. The account balance shown by the app should come from your connected Deriv session.</p><p><strong>Before trading:</strong> confirm whether the selected account is demo or real, check the currency and balance, and never share your password or API token.</p><p>This panel does not change account settings, transfer funds, or override Deriv's account controls.</p>
    </section>;
    return <section style={panel}><h2>Trade History</h2><p>Your dedicated history tab is ready as the place for your real records, but it is not yet connected to Deriv transaction/statement data.</p><p>No sample trades are shown as real. The next integration step is to request authorized transaction history from Deriv and display the returned records, timestamps, contract details, and profit/loss.</p></section>;
};

const SmartPipsComingSoonTab = ({ feature }: { feature: 'bulk-trader' | 'pro-ai' | 'dual-edge' | 'copy-trading' | 'manual-trader' | 'tradingview' }) => {
    const content = {
        'bulk-trader': { title: 'Bulk Trader', icon: '📦', description: 'A digit-focused workspace for preparing and managing multiple trade setups. This tool is not active yet.' },
        'pro-ai': { title: 'Pro AI', icon: '✨', description: 'An AI-assisted digit strategy workspace planned for analysis, rule explanations, and strategy review. It is not active yet.' },
        'dual-edge': { title: 'Dual Edge', icon: '🔁', description: 'A planned SmartPips digit-strategy workspace for comparing two digit-based approaches. It is not active yet.' },
        'copy-trading': { title: 'Copy Trading', icon: '📋', description: 'A planned area for following digit-trading strategies. Copying trades involves risk and this feature is not active yet.' },
        'manual-trader': { title: 'Manual Trader', icon: '🖐️', description: 'A planned manual digit-contract trading workspace. It is not active yet.' },
        'tradingview': { title: 'TradingView', icon: '📊', description: 'A planned charting shortcut and digit-market context workspace. It is not active yet.' },
    }[feature];
    return <section className='smartpips-coming-soon'>
        <div className='smartpips-coming-soon__icon' aria-hidden='true'>{content.icon}</div>
        <h2>{content.title}</h2>
        <p>{content.description}</p>
        <span className='smartpips-coming-soon__status'>COMING SOON</span>
        <p className='smartpips-coming-soon__note'>SmartPips is focused on Deriv digit trading. This section will be developed around digit markets and contracts.</p>
    </section>;
};

const AppWrapper = observer(() => {
    const { connectionStatus } = useApiBase();
    const { dashboard, load_modal, run_panel, quick_strategy, summary_card, blockly_store } = useStore();
    const { is_loading } = blockly_store;
    const {
        active_tab,
        active_tour,
        is_chart_modal_visible,
        is_trading_view_modal_visible,
        setActiveTab,
        setWebSocketState,
        setActiveTour,
        setTourDialogVisibility,
    } = dashboard;
    const { dashboard_strategies } = load_modal;
    const {
        is_dialog_open,
        is_drawer_open,
        dialog_options,
        onCancelButtonClick,
        onCloseDialog,
        onOkButtonClick,
        stopBot,
    } = run_panel;
    const { is_open } = quick_strategy;
    const { cancel_button_text, ok_button_text, title, message, dismissable, is_closed_on_cancel } = dialog_options as {
        [key: string]: string;
    };
    const { clear } = summary_card;
    const { DASHBOARD, BOT_BUILDER } = DBOT_TABS;
    const init_render = React.useRef(true);
    const hash = ['dashboard', 'bot_builder', 'trading-bots', 'bulk-trader', 'pro-ai', 'dual-edge', 'analysis-tool', 'copy-trading', 'chart', 'risk-calculator', 'manual-trader', 'tradingview', 'tutorial', 'account-management', 'trade-history'];
    const { isDesktop } = useDevice();
    const location = useLocation();
    const navigate = useNavigate();
    const [left_tab_shadow, setLeftTabShadow] = useState<boolean>(false);
    const [right_tab_shadow, setRightTabShadow] = useState<boolean>(false);

    // Trade type modal state
    const [tradeTypeModalState, setTradeTypeModalState] = useState(getModalState());

    /**
     * Helper function to get modal props with enhanced type safety and clear documentation
     *
     * Props serve distinct purposes:
     * - current_trade_type: Technical identifier for API/internal use (format: "category/type")
     * - current_trade_type_display_name: Human-readable name for UI display
     *
     * This separation ensures proper data flow between technical systems and user interface
     */
    const getTradeTypeModalProps = () => {
        const { tradeTypeData } = tradeTypeModalState;

        return {
            is_visible: tradeTypeModalState.isVisible,
            trade_type_display_name: tradeTypeData?.displayName || '',

            // Technical identifier for internal/API use (e.g., "callput/callput")
            // Used by backend systems and technical integrations
            current_trade_type: tradeTypeData?.currentTradeType
                ? `${tradeTypeData.currentTradeType.tradeTypeCategory}/${tradeTypeData.currentTradeType.tradeType}`
                : 'N/A',

            // Human-readable display name for UI (e.g., "Rise/Fall")
            // Used for user-facing text and modal content
            current_trade_type_display_name: tradeTypeData?.currentTradeTypeDisplayName || 'N/A',

            onConfirm: handleTradeTypeConfirm,
            onCancel: handleTradeTypeCancel,
        };
    };

    // App Builder embeds the bot at /bot/preview — open the bot builder there by
    // default (instead of the dashboard) when no explicit #tab hash is present.
    const is_preview_mode = window.location.pathname.includes('/preview');
    let tab_value: number | string = active_tab;
    const GetHashedValue = (tab: number) => {
        tab_value = location.hash?.split('#')[1];
        if (!tab_value) return is_preview_mode ? BOT_BUILDER : tab;
        return Number(hash.indexOf(String(tab_value)));
    };
    const active_hash_tab = GetHashedValue(active_tab);

    // Set up modal state change listener
    React.useEffect(() => {
        setModalStateChangeCallback(new_state => {
            setTradeTypeModalState(new_state);
        });
    }, [is_loading]);

    // Reset URL parameter processing when location changes
    React.useEffect(() => {
        resetUrlParamProcessing();
    }, [location.search]);

    React.useEffect(() => {
        const el_dashboard = document.getElementById('id-dbot-dashboard');
        const el_tutorial = document.getElementById('id-tutorials');

        const observer_dashboard = new window.IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setLeftTabShadow(false);
                    return;
                }
                setLeftTabShadow(true);
            },
            {
                root: null,
                threshold: 0.5, // set offset 0.1 means trigger if atleast 10% of element in viewport
            }
        );

        const observer_tutorial = new window.IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setRightTabShadow(false);
                    return;
                }
                setRightTabShadow(true);
            },
            {
                root: null,
                threshold: 0.5, // set offset 0.1 means trigger if atleast 10% of element in viewport
            }
        );
        observer_dashboard.observe(el_dashboard);
        observer_tutorial.observe(el_tutorial);
    });

    React.useEffect(() => {
        if (connectionStatus !== CONNECTION_STATUS.OPENED) {
            const is_bot_running = document.getElementById('db-animation__stop-button') !== null;
            if (is_bot_running) {
                clear();
                stopBot();
                api_base.setIsRunning(false);
                setWebSocketState(false);
            }
        }
    }, [clear, connectionStatus, setWebSocketState, stopBot]);

    // Update tab shadows height to match bot builder height
    const updateTabShadowsHeight = () => {
        const botBuilderEl = document.getElementById('id-bot-builder');
        const leftShadow = document.querySelector('.tabs-shadow--left') as HTMLElement;
        const rightShadow = document.querySelector('.tabs-shadow--right') as HTMLElement;

        if (botBuilderEl && leftShadow && rightShadow) {
            const height = botBuilderEl.offsetHeight;
            leftShadow.style.height = `${height}px`;
            rightShadow.style.height = `${height}px`;
        }
    };

    React.useEffect(() => {
        let pollTimeoutId: ReturnType<typeof setTimeout> | null = null;

        // Handle URL trade type parameters when switching to Bot Builder tab
        if (active_tab === BOT_BUILDER) {
            // Use requestAnimationFrame to ensure Blockly workspace is fully initialized
            requestAnimationFrame(() => {
                // Disable automatic URL parameter application to prevent changes before modal
                disableUrlParameterApplication();

                // Set up listener for manual trade type changes (only once)
                setupTradeTypeChangeListener();

                // Create unified handler for both immediate and delayed execution
                const handleTradeTypeModal = () => {
                    checkAndShowTradeTypeModal(
                        // onConfirm: Changes are now handled by the modal component
                        () => {
                            // Re-enable URL parameter application for future parameters
                            enableUrlParameterApplication();
                        },
                        // onCancel: URL parameter removal is now handled by the modal component
                        () => {}
                    );
                };

                // Wait for Blockly to finish loading before checking for URL parameters
                if (!blockly_store.is_loading) {
                    // Blockly is loaded, but add longer delay to ensure workspace is fully initialized
                    // and trade type fields are populated
                    setTimeout(() => {
                        handleTradeTypeModal();
                    }, 500);
                } else {
                    // Blockly is still loading, wait for it to finish with optimized polling
                    let pollAttempts = 0;
                    const maxPollAttempts = 10; // Maximum 5 seconds (10 * 500ms) - optimized performance

                    const checkBlocklyLoaded = () => {
                        if (!blockly_store.is_loading) {
                            handleTradeTypeModal();
                            return; // Exit polling once loaded
                        }

                        if (pollAttempts < maxPollAttempts) {
                            pollAttempts++;
                            // Use 500ms intervals for better performance (5x improvement from 100ms)
                            pollTimeoutId = setTimeout(checkBlocklyLoaded, 500);
                        } else {
                            console.warn(
                                'Blockly loading timeout after 5 seconds - proceeding without URL parameter check'
                            );
                        }
                    };

                    checkBlocklyLoaded();
                }
            });
        }

        // Cleanup function to prevent memory leaks
        return () => {
            if (pollTimeoutId) {
                clearTimeout(pollTimeoutId);
                pollTimeoutId = null;
            }
        };
    }, [active_tab, is_loading]);

    React.useEffect(() => {
        // Run on mount and when active tab changes
        updateTabShadowsHeight();

        if (is_open) {
            setTourDialogVisibility(false);
        }
        if (init_render.current) {
            setActiveTab(Number(active_hash_tab));
            if (!isDesktop) handleTabChange(Number(active_hash_tab));
            init_render.current = false;
        } else {
            // Preserve URL parameters when navigating
            const currentSearch = window.location.search;
            navigate(`${currentSearch}#${hash[active_tab] || hash[0]}`);
        }
        if (active_tour !== '') {
            setActiveTour('');
        }

        // Prevent scrolling when tutorial tab is active (only on mobile)
        const mainElement = document.querySelector('.main__container');
        if (active_tab === DBOT_TABS.TUTORIAL && !isDesktop) {
            document.body.style.overflow = 'hidden';
            if (mainElement instanceof HTMLElement) {
                mainElement.classList.add('no-scroll');
            }
        } else {
            document.body.style.overflow = '';
            if (mainElement instanceof HTMLElement) {
                mainElement.classList.remove('no-scroll');
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active_tab]);

    React.useEffect(() => {
        const trashcan_init_id = setTimeout(() => {
            if (active_tab === BOT_BUILDER && Blockly?.derivWorkspace?.trashcan) {
                const trashcanY = window.innerHeight - 250;
                let trashcanX;
                if (is_drawer_open) {
                    trashcanX = isDbotRTL() ? 380 : window.innerWidth - 460;
                } else {
                    trashcanX = isDbotRTL() ? 20 : window.innerWidth - 100;
                }
                Blockly?.derivWorkspace?.trashcan?.setTrashcanPosition(trashcanX, trashcanY);
            }
        }, 100);

        return () => {
            clearTimeout(trashcan_init_id); // Clear the timeout on unmount
        };
        //eslint-disable-next-line react-hooks/exhaustive-deps
    }, [active_tab, is_drawer_open]);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout>;
        if (dashboard_strategies.length > 0) {
            // Needed to pass this to the Callback Queue as on tab changes
            // document title getting override by 'Bot | Deriv' only
            timer = setTimeout(() => {
                updateWorkspaceName();
            });
        }
        return () => {
            if (timer) clearTimeout(timer);
        };
    }, [dashboard_strategies, active_tab]);

    const handleTabChange = React.useCallback(
        (tab_index: number) => {
            setActiveTab(tab_index);
            const el_id = TAB_IDS[tab_index];
            if (el_id) {
                const el_tab = document.getElementById(el_id);
                setTimeout(() => {
                    el_tab?.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
                }, 10);
            }
        },
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [active_tab]
    );

    // [AI]
    const handleLoginGeneration = async () => {
        const oauthUrl = await generateOAuthURL();
        if (oauthUrl) {
            window.location.replace(oauthUrl);
        } else {
            console.error('Failed to generate OAuth URL');
        }
    };
    // [/AI]
    return (
        <React.Fragment>
            <div className='main'>
                <div
                    className={classNames('main__container', {
                        'main__container--active': active_tour && active_tab === DASHBOARD && !isDesktop,
                    })}
                >
                    <div>
                        {!isDesktop && left_tab_shadow && <span className='tabs-shadow tabs-shadow--left' />}{' '}
                        <Tabs active_index={active_tab} className='main__tabs' onTabItemClick={handleTabChange} top>
                            <div label={<><Icon icon='IcDashboard' size={24} className='smartpips-tab-icon' /><Localize i18n_default_text='Dashboard' /></>} id='id-dbot-dashboard'>
                                <Dashboard handleTabChange={handleTabChange} />
                            </div>
                            <div label={<><Icon icon='IcBotBuilder' size={24} className='smartpips-tab-icon' /><Localize i18n_default_text='Bot Builder' /></>} id='id-bot-builder' />
                            <div label={<><Icon icon='IcQuickStrategy' size={24} className='smartpips-tab-icon' /><Localize i18n_default_text='Trading Bots' /></>} id='id-free-bots'>
                                <SmartPipsFeatureTab feature='free-bots' handleTabChange={handleTabChange} />
                            </div>
                            <div label={<><Icon icon='IcBox' size={24} className='smartpips-tab-icon' />Bulk Trader</>} id='id-bulk-trader'><SmartPipsComingSoonTab feature='bulk-trader' /></div>
                            <div label={<><Icon icon='IcQuickStrategy' size={24} className='smartpips-tab-icon' />Pro AI</>} id='id-pro-ai'><SmartPipsComingSoonTab feature='pro-ai' /></div>
                            <div label={<><Icon icon='IcRedo' size={24} className='smartpips-tab-icon' />Dual Edge</>} id='id-dual-edge'><SmartPipsComingSoonTab feature='dual-edge' /></div>
                            <div label={<><Icon icon='IcSearch' size={24} className='smartpips-tab-icon' /><Localize i18n_default_text='Analysis Tool' /></>} id='id-analysis-tool'>
                                <Suspense fallback={<ChunkLoader message={localize('Please wait, loading digit analysis...')} />}>
                                    <AnalysisTool />
                                </Suspense>
                            </div>
                            <div label={<><Icon icon='IcMigrateStrategy' size={24} className='smartpips-tab-icon' />Copy Trading</>} id='id-copy-trading'><SmartPipsComingSoonTab feature='copy-trading' /></div>
                            <div label={<><Icon icon='IcChart' size={24} className='smartpips-tab-icon' /><Localize i18n_default_text='Charts' /></>} id='id-charts'>
                                <Suspense fallback={<ChunkLoader message={localize('Please wait, loading chart...')} />}>
                                    <ChartWrapper show_digits_stats={false} />
                                </Suspense>
                            </div>
                            <div label={<><Icon icon='IcReports' size={24} className='smartpips-tab-icon' />Risk Calculator</>} id='id-risk-calculator'><SmartPipsFeatureTab feature='risk-calculator' handleTabChange={handleTabChange} /></div>
                            <div label={<><Icon icon='IcPlay' size={24} className='smartpips-tab-icon' />Manual Trader</>} id='id-manual-trader'><SmartPipsComingSoonTab feature='manual-trader' /></div>
                            <div label={<><Icon icon='IcTradingViewChart' size={24} className='smartpips-tab-icon' />TradingView</>} id='id-tradingview'><SmartPipsComingSoonTab feature='tradingview' /></div>
                            <div label={<><Icon icon='IcTutorials' size={24} className='smartpips-tab-icon' /><Localize i18n_default_text='Tutorials' /></>} id='id-tutorials'>
                                <div className='tutorials-wrapper'>
                                    <Suspense fallback={<ChunkLoader message={localize('Please wait, loading tutorials...')} />}>
                                        <Tutorial handleTabChange={handleTabChange} />
                                    </Suspense>
                                </div>
                            </div>
                            <div label={<><Icon icon='IcReports' size={24} className='smartpips-tab-icon' />Account Management</>} id='id-account-management'><SmartPipsFeatureTab feature='account' handleTabChange={handleTabChange} /></div>
                            <div label={<><Icon icon='IcReports' size={24} className='smartpips-tab-icon' />Trade History</>} id='id-trade-history'><SmartPipsFeatureTab feature='history' handleTabChange={handleTabChange} /></div>
                        </Tabs>
                        {!isDesktop && right_tab_shadow && <span className='tabs-shadow tabs-shadow--right' />}{' '}
                    </div>
                </div>
            </div>
            <DesktopWrapper>
                <div className='main__run-strategy-wrapper'>
                    <RunStrategy />
                    <RunPanel />
                </div>
                <ChartModal />
                <TradingViewModal />
            </DesktopWrapper>
            <MobileWrapper>{!is_open && <RunPanel />}</MobileWrapper>
            <Dialog
                cancel_button_text={cancel_button_text || localize('Cancel')}
                className='dc-dialog__wrapper--fixed'
                confirm_button_text={ok_button_text || localize('Ok')}
                has_close_icon
                is_mobile_full_width={false}
                is_visible={is_dialog_open}
                onCancel={onCancelButtonClick}
                onClose={onCloseDialog}
                onConfirm={onOkButtonClick || onCloseDialog}
                portal_element_id='modal_root'
                title={title}
                login={handleLoginGeneration}
                dismissable={dismissable} // Prevents closing on outside clicks
                is_closed_on_cancel={is_closed_on_cancel}
            >
                {message}
            </Dialog>

            {/* Trade Type Confirmation Modal */}
            {(() => {
                const modalProps = getTradeTypeModalProps();
                return (
                    <TradeTypeConfirmationModal
                        is_visible={modalProps.is_visible}
                        trade_type_display_name={modalProps.trade_type_display_name}
                        current_trade_type={modalProps.current_trade_type}
                        current_trade_type_display_name={modalProps.current_trade_type_display_name}
                        onConfirm={modalProps.onConfirm}
                        onCancel={modalProps.onCancel}
                    />
                );
            })()}
        </React.Fragment>
    );
});

export default AppWrapper;
