import { Outlet } from "react-router-dom";

export default function Layout() {
  return (
    <div className="min-h-screen px-4 sm:px-6 md:px-8 lg:px-12 xl:px-16 2xl:px-24 max-w-screen-2xl mx-auto">
      <Outlet />
    </div>
  )
}
