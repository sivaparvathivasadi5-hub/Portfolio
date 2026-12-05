import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
export default function UserRoute() { const { user } = useAuth(); return user?.role === 'user' ? <Outlet/> : <Navigate to="/admin" replace/> }
