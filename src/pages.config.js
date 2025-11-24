import Dashboard from './pages/Dashboard';
import AddVoucher from './pages/AddVoucher';
import VoucherDetails from './pages/VoucherDetails';
import Settings from './pages/Settings';
import Archive from './pages/Archive';
import Family from './pages/Family';
import Admin from './pages/Admin';
import CreateFamily from './pages/CreateFamily';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "AddVoucher": AddVoucher,
    "VoucherDetails": VoucherDetails,
    "Settings": Settings,
    "Archive": Archive,
    "Family": Family,
    "Admin": Admin,
    "CreateFamily": CreateFamily,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: __Layout,
};