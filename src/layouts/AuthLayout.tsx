import { Outlet } from 'react-router-dom'

/** Les pages d'authentification occupent tout l'écran et gèrent elles-mêmes leur mise en page. */
export function AuthLayout() {
  return <Outlet />
}
