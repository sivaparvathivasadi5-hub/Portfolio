import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar.jsx'
import DashboardNavbar from '../components/DashboardNavbar.jsx'
export default function DashboardLayout({ admin = false }) { return <div className="dashboard"><Sidebar admin={admin}/><div className="dashboard-main"><DashboardNavbar title={admin ? 'portfolioReviews' : 'workspace'}/><main className="dashboard-content"><Outlet/></main></div></div> }
