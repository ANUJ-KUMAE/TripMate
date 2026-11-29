import { createBrowserRouter } from 'react-router-dom'
import { ROUTES } from '@/constants/routes'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { DashboardLayout } from '@/components/layout/DashboardLayout'
import { ProtectedRoute } from '@/features/auth/components/ProtectedRoute'

import {
  DashboardHomePage,
  LoginPage,
  RegisterPage,
  VerifyEmailPage,
  VerifyPhonePage,
  PropertiesPage,
  PropertyDetailPage,
  MyTripsPage,
  CreateListingPage,
  ProfilePage,
  NotFoundPage,
} from '@/pages'

export const router = createBrowserRouter([
  // Main Dashboard Application Shell (Sidebar + Header)
  {
    path: '/',
    element: <DashboardLayout />,
    children: [
      {
        index: true,
        element: <DashboardHomePage />,
      },
      {
        path: ROUTES.PROPERTIES,
        element: <PropertiesPage />,
      },
      {
        path: '/properties/:id',
        element: <PropertyDetailPage />,
      },
      {
        element: <ProtectedRoute />,
        children: [
          {
            path: ROUTES.PROFILE,
            element: <ProfilePage />,
          },
          {
            path: ROUTES.MY_TRIPS,
            element: <MyTripsPage />,
          },
          {
            path: ROUTES.CREATE_PROPERTY,
            element: <CreateListingPage />,
          },
        ],
      },
    ],
  },
  // Auth Layout (Full-page panoramic view for sign-in/sign-up)
  {
    element: <AuthLayout />,
    children: [
      {
        path: ROUTES.LOGIN,
        element: <LoginPage />,
      },
      {
        path: ROUTES.REGISTER,
        element: <RegisterPage />,
      },
    ],
  },
  // Standalone Centered OTP Verification Pages
  {
    path: ROUTES.VERIFY_EMAIL,
    element: <VerifyEmailPage />,
  },
  {
    path: ROUTES.VERIFY_PHONE,
    element: <VerifyPhonePage />,
  },
  // 404 Catch-All
  {
    path: '*',
    element: <NotFoundPage />,
  },
])
