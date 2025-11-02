import Dashboard from './pages/Dashboard';
import AddVoucher from './pages/AddVoucher';
import VoucherDetails from './pages/VoucherDetails';
import Settings from './pages/Settings';
import Archive from './pages/Archive';
import Layout from './Layout.jsx';


export const PAGES = {
    "Dashboard": Dashboard,
    "AddVoucher": AddVoucher,
    "VoucherDetails": VoucherDetails,
    "Settings": Settings,
    "Archive": Archive,
}

export const pagesConfig = {
    mainPage: "Dashboard",
    Pages: PAGES,
    Layout: Layout,
};