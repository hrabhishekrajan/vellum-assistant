/**
 * IPC channel name constants.
 *
 * Using string constants (rather than inline literals) catches typos at
 * compile time and makes the full channel surface grep-able from a single
 * location. Channels are grouped by the bridge surface they belong to.
 */

// App
export const APP_VERSION_INFO = "mementra:app:versionInfo";
export const APP_OPEN_WEBSITE = "mementra:app:openWebsite";

// Config
export const CONFIG_GET = "mementra:config:get";

// Text insertion
export const TEXT_INSERT = "mementra:text:insertIntoFrontApp";
export const TEXT_UNDO = "mementra:text:undoInFrontApp";
export const TEXT_OPEN_SETTINGS = "mementra:text:openAutomationSettings";

// System permissions
export const PERMISSION_GUIDE_CANCEL = "mementra:permissions:guide:cancel";
export const PERMISSION_SETUP_BEGIN = "mementra:permissions:setup:begin";
export const PERMISSION_GUIDE_GET = "mementra:permissions:guide:get";
export const PERMISSION_GUIDE_STATE = "mementra:permissions:guide:state";
export const PERMISSION_GUIDE_READY = "mementra:permissions:guide:ready";
export const PERMISSION_GUIDE_DISMISS = "mementra:permissions:guide:dismiss";
export const PERMISSION_GUIDE_DRAG = "mementra:permissions:guide:drag";
export const PERMISSION_GUIDE_REVEAL = "mementra:permissions:guide:reveal";

export const PERMISSIONS_GET_STATE = "mementra:permissions:getState";
export const PERMISSIONS_REQUEST = "mementra:permissions:request";
export const PERMISSIONS_OPEN_SETTINGS = "mementra:permissions:openSettings";
export const PERMISSIONS_QUIT_AND_REOPEN = "mementra:permissions:quitAndReopen";
export const PERMISSIONS_STATE_EVENT = "mementra:permissions:state";

// Auth
export const AUTH_START_OAUTH = "mementra:auth:startOAuth";
export const AUTH_CANCEL_OAUTH = "mementra:auth:cancelOAuth";
export const AUTH_GET_SESSION_TOKEN = "mementra:auth:getSessionToken";
export const AUTH_SIGN_OUT = "mementra:auth:signOut";

// Hotkeys
export const HOTKEYS_GET = "mementra:hotkeys:get";
export const HOTKEYS_SET = "mementra:hotkeys:set";
export const HOTKEYS_CHANGED = "mementra:hotkeys:changed";

// Launch at login
export const LAUNCH_AT_LOGIN_GET = "mementra:launchAtLogin:get";
export const LAUNCH_AT_LOGIN_SET = "mementra:launchAtLogin:set";

// Feature flags
export const FEATURE_FLAGS_SET = "mementra:featureFlags:set";

// Diagnostics
export const DIAGNOSTICS_SET_SHARE = "mementra:diagnostics:setShareDiagnostics";

// Helper (native sidecar)
export const HELPER_PING = "mementra:helper:ping";
export const HELPER_GET_STATE = "mementra:helper:state:get";
export const HELPER_RESTART = "mementra:helper:restart";
export const HELPER_STATE_EVENT = "mementra:helper:state";
export const HELPER_HOTKEY_SET_VOICE_MODE_CHORD =
  "mementra:helper:hotkey:setVoiceModeChord";
export const HELPER_HOTKEY_SET_MODIFIER_HOLD =
  "mementra:helper:hotkey:setModifierHold";
export const HELPER_HOTKEY_SET_CHORDS = "mementra:helper:hotkey:setChords";
export const HELPER_HOTKEY_READ_FRONT_SELECTION =
  "mementra:helper:hotkey:readFrontSelection";
export const HELPER_APPS_RUNNING = "mementra:helper:apps:running";
export const HELPER_APPS_QUIT = "mementra:helper:apps:quit";
export const HELPER_APPS_FRONTMOST = "mementra:helper:apps:frontmost";
export const HELPER_INPUT_SET_ACTIVITY_WATCH =
  "mementra:helper:input:setActivityWatch";
export const HELPER_INPUT_ACTIVITY_EVENT = "mementra:helper:input:activity";
export const HELPER_HOTKEY_EVENT = "mementra:helper:hotkey:event";
export const HELPER_HOTKEY_REGISTRATION_EVENT =
  "mementra:helper:hotkey:registration";
export const HELPER_DICTATION_SET_PARTIALS =
  "mementra:helper:dictation:setPartials";
export const HELPER_DICTATION_PARTIAL_EVENT = "mementra:helper:dictation:partial";
export const HELPER_DICTATION_FINALIZED_EVENT =
  "mementra:helper:dictation:finalized";
export const HELPER_DICTATION_TRANSCRIBE = "mementra:helper:dictation:transcribe";
export const HELPER_DICTATION_TRANSCRIBED_EVENT =
  "mementra:helper:dictation:transcribed";

// Commands
export const COMMAND_EVENT = "mementra:command";

// Status
export const STATUS_CONNECTION = "mementra:status:connection";

// Identity
export const IDENTITY_NAME = "mementra:identity:name";

// Icon / avatar
export const ICON_SET_AVATAR = "mementra:icon:setAvatar";
export const ICON_SET_CHARACTER = "mementra:icon:setCharacter";

// Dock
export const DOCK_SET_BADGE = "mementra:dock:setBadge";

// Downloads
export const DOWNLOADS_DONE_EVENT = "mementra:downloads:done";
export const DOWNLOADS_REVEAL = "mementra:downloads:reveal";

// Local mode
export const LOCAL_MODE_HATCH = "mementra:localMode:hatch";
export const LOCAL_MODE_READ_LOCKFILE = "mementra:localMode:readLockfile";
export const LOCAL_MODE_SAVE_ASSISTANT =
  "mementra:localMode:saveLockfileAssistant";
export const LOCAL_MODE_REPLACE_PLATFORM =
  "mementra:localMode:replacePlatformAssistants";
export const LOCAL_MODE_RETIRE = "mementra:localMode:retire";
export const LOCAL_MODE_UNPAIR = "mementra:localMode:unpair";
export const LOCAL_MODE_SLEEP = "mementra:localMode:sleep";
export const LOCAL_MODE_WAKE = "mementra:localMode:wake";
export const LOCAL_MODE_UPGRADE = "mementra:localMode:upgrade";
export const LOCAL_MODE_STATUS = "mementra:localMode:status";
export const LOCAL_MODE_GUARDIAN_TOKEN = "mementra:localMode:guardianToken";
export const LOCAL_MODE_READ_ASSISTANT_AVATAR =
  "mementra:localMode:readAssistantAvatar";

// Menu
export const MENU_SET_PLATFORM_SESSION = "mementra:menu:setPlatformSession";
export const MENU_TITLES = "mementra:menu:titles";
export const MENU_POPUP = "mementra:menu:popup";

// Main window
export const MAIN_WINDOW_ENSURE_VISIBLE = "mementra:mainWindow:ensureVisible";
export const MAIN_WINDOW_SET_ONBOARDING = "mementra:mainWindow:setOnboarding";
export const MAIN_WINDOW_SET_TITLE_BAR_OVERLAY =
  "mementra:mainWindow:setTitleBarOverlay";

// Power events
export const POWER_EVENT = "mementra:power:event";

// Deep links
export const DEEP_LINKS_DRAIN = "mementra:deepLinks:drain";
export const DEEP_LINKS_SUBSCRIBE = "mementra:deepLinks:subscribe";
export const DEEP_LINKS_UNSUBSCRIBE = "mementra:deepLinks:unsubscribe";
export const DEEP_LINKS_EVENT = "mementra:deepLinks:event";

// File open
export const FILE_OPEN_DRAIN = "mementra:fileOpen:drain";
export const FILE_OPEN_SUBSCRIBE = "mementra:fileOpen:subscribe";
export const FILE_OPEN_UNSUBSCRIBE = "mementra:fileOpen:unsubscribe";
export const FILE_OPEN_EVENT = "mementra:fileOpen:event";

// Feedback
export const FEEDBACK_DIAGNOSTICS = "mementra:feedback:diagnostics";
export const FEEDBACK_LOGS = "mementra:feedback:logs";

// Connectivity
export const CONNECTIVITY_GET = "mementra:connectivity:get";
export const CONNECTIVITY_STATE = "mementra:connectivity:state";
export const CONNECTIVITY_SET_DEVICE = "mementra:connectivity:device";
export const CONNECTIVITY_RETRY = "mementra:connectivity:retry";

// Notifications
export const NOTIFICATIONS_SHOW = "mementra:notifications:show";
export const NOTIFICATIONS_ACTION = "mementra:notifications:action";
export const NOTIFICATIONS_REGISTER_IDENTITY_PUBLISHER =
  "mementra:notifications:registerIdentityPublisher";
export const NOTIFICATIONS_PREPARE_IDENTITY =
  "mementra:notifications:prepareIdentity";
export const NOTIFICATIONS_RESET_IDENTITIES =
  "mementra:notifications:resetIdentities";

// Window attention
export const WINDOW_ATTENTION = "mementra:window:attention";

// Bundle confirm
export const BUNDLE_CONFIRM_GET_DATA = "mementra:bundleConfirm:getData";
export const BUNDLE_CONFIRM_RESPOND = "mementra:bundleConfirm:respond";

// Quick input
export const QUICK_INPUT_SUBMIT = "mementra:quickInput:submit";
export const QUICK_INPUT_DISMISS = "mementra:quickInput:dismiss";

// Command palette
export const COMMAND_PALETTE_OPEN = "mementra:commandPalette:open";
export const COMMAND_PALETTE_DISMISS = "mementra:commandPalette:dismiss";
export const COMMAND_PALETTE_SELECT = "mementra:commandPalette:select";

// Dictation overlay
export const DICTATION_OVERLAY_SET_STATE = "mementra:dictationOverlay:setState";
export const DICTATION_OVERLAY_STATE_EVENT = "mementra:dictationOverlay:state";
export const DICTATION_OVERLAY_GET_STATE = "mementra:dictationOverlay:getState";
export const DICTATION_OVERLAY_REQUEST_STOP =
  "mementra:dictationOverlay:requestStop";
export const DICTATION_OVERLAY_STOP_REQUESTED =
  "mementra:dictationOverlay:stopRequested";
export const DICTATION_OVERLAY_SET_INTERACTIVE =
  "mementra:dictationOverlay:setInteractive";
export const DICTATION_OVERLAY_SET_HIT_REGION =
  "mementra:dictationOverlay:setHitRegion";

// Voice activity: the running live-voice session, as the companion surface
// renders it. The session's window publishes; the surface's window presses.
export const VOICE_ACTIVITY_START = "mementra:voiceActivity:start";
export const VOICE_ACTIVITY_UPDATE = "mementra:voiceActivity:update";
export const VOICE_ACTIVITY_END = "mementra:voiceActivity:end";
export const VOICE_ACTIVITY_CONTROL = "mementra:voiceActivity:control";
export const VOICE_ACTIVITY_CONTROL_EVENT = "mementra:voiceActivity:controlEvent";

// Companion surface: the always-present floating avatar
export const COMPANION_GET_STATE = "mementra:companion:getState";
export const COMPANION_STATE_EVENT = "mementra:companion:state";
export const COMPANION_SET_INTERACTIVE = "mementra:companion:setInteractive";
export const COMPANION_MOVE_BY = "mementra:companion:moveBy";
export const COMPANION_RELEASE = "mementra:companion:release";
export const COMPANION_START_VOICE = "mementra:companion:startVoice";
export const COMPANION_TOGGLE_WATCH = "mementra:companion:toggleWatch";
export const COMPANION_LIST_CAPTURE_SOURCES =
  "mementra:companion:listCaptureSources";
export const COMPANION_SET_SCREEN_SHARE = "mementra:companion:setScreenShare";
export const COMPANION_SET_ANNOTATING = "mementra:companion:setAnnotating";
export const COMPANION_TOGGLE_ANNOTATING = "mementra:companion:toggleAnnotating";
export const COMPANION_CLEAR_MARKS = "mementra:companion:clearMarks";
export const COMPANION_SET_ANNOTATION_TOOL =
  "mementra:companion:setAnnotationTool";
export const COMPANION_ANNOTATE_SHARE = "mementra:companion:annotateShare";
export const COMPANION_SET_FRAME_SCROLLING =
  "mementra:companion:setFrameScrolling";
export const COMPANION_FRAME_DRAWN = "mementra:companion:frameDrawn";
export const COMPANION_CAPTURE_SCREEN = "mementra:companion:captureScreen";
export const COMPANION_SHARED_FRAME = "mementra:companion:sharedFrame";
export const COMPANION_SHARE_TARGETS = "mementra:companion:shareTargets";
export const COMPANION_ANSWER_WATCH_RETRO = "mementra:companion:answerWatchRetro";
export const COMPANION_ANSWER_DICTATION_OFFER =
  "mementra:companion:answerDictationOffer";
export const COMPANION_SET_UNPLACED_DICTATION_OFFER =
  "mementra:companion:setUnplacedDictationOffer";
export const COMPANION_ANSWER_POPOVER = "mementra:companion:answerPopover";
export const COMPANION_SET_POPOVER_SIZE = "mementra:companion:setPopoverSize";
export const COMPANION_SET_POPOVER_VIEW = "mementra:companion:setPopoverView";
export const COMPANION_SET_ATTACHED_POPOVER_HEIGHT =
  "mementra:companion:setAttachedPopoverHeight";
export const COMPANION_TOGGLE_PICKER = "mementra:companion:togglePicker";
export const COMPANION_OPEN_LINK = "mementra:companion:openLink";
export const COMPANION_TAKES_PROMPTS = "mementra:companion:takesPrompts";
export const COMPANION_ACTIVATE = "mementra:companion:activate";
export const COMPANION_SET_CONTEXT = "mementra:companion:setContext";
export const COMPANION_ADVANCE_INTRO = "mementra:companion:advanceIntro";
export const COMPANION_CONTEXT_MENU = "mementra:companion:contextMenu";

// Popout
export const POPOUT_OPEN = "mementra:popout:open";

// Auto-update
export const UPDATE_GET_STATE = "mementra:update:getState";
export const UPDATE_CHECK = "mementra:update:check";
export const UPDATE_INSTALL = "mementra:update:install";
export const UPDATE_STATE_EVENT = "mementra:update:state";
