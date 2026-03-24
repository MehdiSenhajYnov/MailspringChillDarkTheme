import {
  AccountStore,
  ComponentRegistry,
  FocusedPerspectiveStore,
  React,
  WorkspaceStore,
  localized,
} from 'mailspring-exports';
import AvatarFactory from './avatar-factory';
import { stopCleanup } from './avatar-image';

const SmallAvatar = AvatarFactory(32, 'SmallAvatar');
const LargeAvatar = AvatarFactory(42, 'LargeAvatar');
let NativeAccountSwitcher = null;

try {
  const accountSwitcherModule = require(
    '/app/share/mailspring/resources/app.asar/internal_packages/account-sidebar/lib/components/account-switcher.js',
  );
  NativeAccountSwitcher = accountSwitcherModule.default || accountSwitcherModule;
} catch (error) {
  NativeAccountSwitcher = null;
}

function currentSidebarState() {
  const accounts = AccountStore.accounts() || [];
  const sidebarAccountIds = FocusedPerspectiveStore.sidebarAccountIds() || [];
  let label = '';

  if (sidebarAccountIds.length > 1) {
    label = localized('All Accounts');
  } else if (sidebarAccountIds.length === 1) {
    const account = AccountStore.accountForId(sidebarAccountIds[0]);
    label = (account && account.label) || '';
  } else if (accounts[0]) {
    label = accounts[0].label || '';
  }

  return { accounts, sidebarAccountIds, label };
}

class SidebarToolbarHeader extends React.Component {
  constructor(props) {
    super(props);
    this.state = currentSidebarState();
    this.onStoreChange = () => this.setState(currentSidebarState());
  }

  componentDidMount() {
    this.unsubscribers = [
      AccountStore.listen(this.onStoreChange),
      FocusedPerspectiveStore.listen(this.onStoreChange),
    ];
  }

  componentWillUnmount() {
    (this.unsubscribers || []).forEach((unsubscribe) => unsubscribe && unsubscribe());
  }

  render() {
    if (!this.state.label) {
      return null;
    }

    return (
      <div className="ms-sidebar-toolbar-header" style={{ order: -60 }}>
        <div className="ms-sidebar-toolbar-label" title={this.state.label}>
          {this.state.label}
        </div>
        {NativeAccountSwitcher ? (
          <NativeAccountSwitcher
            accounts={this.state.accounts}
            sidebarAccountIds={this.state.sidebarAccountIds}
          />
        ) : null}
      </div>
    );
  }
}
SidebarToolbarHeader.displayName = 'SidebarToolbarHeader';

class ToolbarControls extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      focused: typeof document === 'undefined' ? true : document.hasFocus(),
    };
  }

  componentDidMount() {
    this.onFocus = () => this.setState({ focused: true });
    this.onBlur = () => this.setState({ focused: false });
    window.addEventListener('focus', this.onFocus);
    window.addEventListener('blur', this.onBlur);
  }

  componentWillUnmount() {
    window.removeEventListener('focus', this.onFocus);
    window.removeEventListener('blur', this.onBlur);
  }

  minimize = () => {
    AppEnv.minimize();
  };

  toggleMaximize = () => {
    const win = AppEnv.getCurrentWindow();
    if (process.platform === 'linux' && win.isMaximized()) {
      win.unmaximize();
      return;
    }
    win.maximize();
  };

  close = () => {
    AppEnv.close();
  };

  render() {
    if (AppEnv.config.get('core.workspace.menubarStyle') !== 'hamburger') {
      return null;
    }

    const focusClass = this.state.focused ? 'window-focused' : 'window-unfocused';

    return (
      <div className={`ms-toolbar-controls-root ${focusClass}`} style={{ order: 10001 }}>
        <div className="ms-window-controls-group" aria-label={localized('Window Controls')}>
          <button
            className="ms-window-control minimize"
            type="button"
            aria-label={localized('Minimize window')}
            onClick={this.minimize}
          >
            <span className="glyph" />
          </button>
          <button
            className="ms-window-control maximize"
            type="button"
            aria-label={localized('Maximize window')}
            onClick={this.toggleMaximize}
          >
            <span className="glyph" />
          </button>
          <button
            className="ms-window-control close"
            type="button"
            aria-label={localized('Close window')}
            onClick={this.close}
          >
            <span className="glyph" />
          </button>
        </div>
      </div>
    );
  }
}
ToolbarControls.displayName = 'ToolbarControls';

export function activate() {
  ComponentRegistry.register(SmallAvatar, { role: 'ThreadListIcon' });
  ComponentRegistry.register(LargeAvatar, { role: 'Thread:MailLabel' });

  if (process.platform === 'linux' && AppEnv.isMainWindow()) {
    ComponentRegistry.register(SidebarToolbarHeader, {
      location: WorkspaceStore.Location.RootSidebar.Toolbar,
    });
    ComponentRegistry.register(ToolbarControls, {
      location: WorkspaceStore.Sheet.Global.Toolbar.Right,
    });
  }
}

export function serialize() {}

export function deactivate() {
  ComponentRegistry.unregister(SmallAvatar);
  ComponentRegistry.unregister(LargeAvatar);
  ComponentRegistry.unregister(SidebarToolbarHeader);
  ComponentRegistry.unregister(ToolbarControls);
  stopCleanup();
}
