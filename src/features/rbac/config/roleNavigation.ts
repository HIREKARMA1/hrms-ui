import type { BackendRoleCode, RoleNavItem, RoleUiConfig } from '../types/roles'
import { ROLE_ROUTE_MAP } from '../utils/roleRouteMap'

import {
  employeeLeaveNavChildren,
  employeePayrollNavChildren,
  leaveNavChildrenForRbac,
  payrollNavChildrenForRbac,
} from './leavePayrollNavChildren'
import { calendarNavChildrenForRbac, employeeCalendarNavChildren } from './calendarNavChildren'
import { employeeLeadsNavChildren, leadsNavChildrenForRbac } from './leadsNavChildren'

function salesLeadsNavItem(prefix: string): RoleNavItem {
  return {
    title: 'Sales Leads',
    path: `${prefix}/sales-leads`,
    iconName: 'Handshake',
    feature: 'salesLeads.view',
    children: [
      { title: 'All Leads', path: `${prefix}/sales-leads/all`, feature: 'salesLeads.manage' },
      { title: 'Team Performance', path: `${prefix}/sales-leads/team`, feature: 'salesLeads.dashboard' },
      { title: 'Employee Activity', path: `${prefix}/sales-leads/employee`, feature: 'salesLeads.dashboard' },
      { title: 'Overview', path: `${prefix}/sales-leads/dashboard`, feature: 'salesLeads.dashboard' },
      { title: 'My Assigned Leads', path: `${prefix}/sales-leads/my`, feature: 'salesLeads.my' },
      { title: 'Bulk Uploads', path: `${prefix}/sales-leads/uploads`, feature: 'salesLeads.upload' },
    ],
  }
}

function recruitmentChildren(prefix: string): RoleNavItem['children'] {
  return [
    { title: 'Setup', path: `${prefix}/recruitment`, isSectionLabel: true },
    {
      title: 'Overview',
      path: `${prefix}/recruitment`,
      feature: 'recruitment.overview',
    },
    {
      title: 'Job Postings',
      path: `${prefix}/recruitment/jobs`,
      feature: 'recruitment.jobs',
    },
    { title: 'Candidates & applications', path: `${prefix}/recruitment`, isSectionLabel: true },
    {
      title: 'Candidates',
      path: `${prefix}/recruitment/candidates`,
      feature: 'recruitment.candidates',
    },
    {
      title: 'Application Pipeline',
      path: `${prefix}/recruitment/pipeline`,
      feature: 'recruitment.pipeline',
    },
    { title: 'Interviews & offers', path: `${prefix}/recruitment`, isSectionLabel: true },
    {
      title: 'Interview Scheduling',
      path: `${prefix}/recruitment/interviews`,
      feature: 'recruitment.interviews',
    },
    {
      title: 'Interview Feedback',
      path: `${prefix}/recruitment/feedback`,
      feature: 'recruitment.feedback',
    },
    {
      title: 'Offers & offer letters',
      path: `${prefix}/recruitment/offers`,
      feature: 'recruitment.offers',
    },
    { title: 'Insights', path: `${prefix}/recruitment`, isSectionLabel: true },
    {
      title: 'Recruitment Analytics',
      path: `${prefix}/recruitment/analytics`,
      feature: 'recruitment.analytics',
    },
  ]
}

/** Manager / Employee: browse and apply only. */
function internalJobsNavChildren(prefix: string): RoleNavItem['children'] {
  return [
    {
      title: 'Open jobs',
      path: `${prefix}/recruitment/jobs`,
      feature: 'recruitment.jobs',
    },
    {
      title: 'My applications',
      path: `${prefix}/recruitment/applications`,
      feature: 'recruitment.jobs',
    },
  ]
}

function attendanceChildren(
  prefix: string,
  options?: { includeSettings?: boolean },
): RoleNavItem['children'] {
  const includeSettings = options?.includeSettings ?? true
  const items: NonNullable<RoleNavItem['children']> = [
    {
      title: 'Attendance Overview',
      path: `${prefix}/attendance`,
      feature: 'attendance.overview',
    },
    {
      title: 'Daily Attendance',
      path: `${prefix}/attendance/daily`,
      feature: 'attendance.daily',
    },
    // Hidden for now — biometric punch-first flow; re-enable when needed.
    // {
    //   title: 'Check-in / Check-out',
    //   path: `${prefix}/attendance/check-in`,
    //   feature: 'attendance.checkIn',
    // },
    // {
    //   title: 'Attendance Corrections',
    //   path: `${prefix}/attendance/corrections`,
    //   feature: 'attendance.corrections',
    // },
    {
      title: 'Attendance Regularization',
      path: `${prefix}/attendance/regularization`,
      feature: 'attendance.regularization',
    },
    {
      title: 'Overtime Management',
      path: `${prefix}/attendance/overtime`,
      feature: 'attendance.overtime',
    },
    {
      title: 'Weekly Off Management',
      path: `${prefix}/attendance/weekly-off`,
      feature: 'attendance.weeklyOff',
    },
    {
      title: 'Work From Home Days',
      path: `${prefix}/attendance/wfh`,
      feature: 'attendance.wfh',
    },
    // {
    //   title: 'Holiday Management',
    //   path: `${prefix}/attendance/holidays`,
    //   feature: 'attendance.holidays',
    // },
    {
      title: 'Attendance Reports',
      path: `${prefix}/attendance/reports`,
      feature: 'attendance.reports',
    },
  ]
  if (includeSettings) {
    items.push({
      title: 'Attendance Settings',
      path: `${prefix}/attendance/settings`,
      feature: 'attendance.settings',
    })
  }
  return items
}

const superAdminNav: RoleNavItem[] = [
  {
    title: 'Dashboard',
    path: '/superadmin/dashboard',
    iconName: 'LayoutDashboard',
  },
  {
    title: 'Worksheet',
    path: '/superadmin/worksheet/team',
    iconName: 'ClipboardList',
    feature: 'worksheet.readAll',
    children: [
      {
        title: 'All Worksheets',
        path: '/superadmin/worksheet/team',
        feature: 'worksheet.readAll',
      },
      {
        title: 'EOD requests',
        path: '/superadmin/worksheet/requests',
        feature: 'worksheet.readAll',
      },
      {
        title: 'Worksheet Settings',
        path: '/superadmin/worksheet/settings',
        feature: 'worksheet.settings',
      },
    ],
  },
  {
    title: 'User Management',
    path: '/superadmin/users',
    iconName: 'Users',
    feature: 'module.users',
  },
  {
    title: 'Employee Management',
    path: '/superadmin/employees',
    iconName: 'UserCog',
    feature: 'employee.overview',
    children: [
      {
        title: 'Employee Overview',
        path: '/superadmin/employees',
        feature: 'employee.overview',
      },
      {
        title: 'Employee Directory',
        path: '/superadmin/employees/directory',
        feature: 'employee.directory',
      },
      {
        title: 'Add Employee',
        path: '/superadmin/employees/add',
        feature: 'employee.registration.edit',
      },
      {
        title: 'Organisation Onboarding',
        path: '/superadmin/organisation-onboarding',
        feature: 'onboarding.list',
      },
    ],
  },
  {
    title: 'Role Management',
    path: '/superadmin/roles',
    iconName: 'Shield',
    feature: 'module.roles',
  },
  {
    title: 'Permission Management',
    path: '/superadmin/permissions',
    iconName: 'KeyRound',
    feature: 'module.permissions',
  },
  {
    title: 'Department Management',
    path: '/superadmin/departments',
    iconName: 'Building2',
    feature: 'employee.organization.view',
  },
  // {
  //   title: 'Designations',
  //   path: '/superadmin/designations',
  //   iconName: 'BadgeCheck',
  //   feature: 'employee.organization.view',
  // },
  {
    title: 'Employee Documents',
    path: '/superadmin/documents',
    iconName: 'FileText',
    feature: 'employee.documents.view',
  },
  {
    title: 'Attendance Management',
    path: '/superadmin/attendance',
    iconName: 'ClipboardList',
    feature: 'attendance.overview',
    children: attendanceChildren('/superadmin'),
  },
  {
    title: 'Leave Management',
    path: '/superadmin/leave',
    iconName: 'CalendarDays',
    children: leaveNavChildrenForRbac('SUPER_ADMIN', '/superadmin'),
  },
  {
    title: 'Payroll Management',
    path: '/superadmin/payroll',
    iconName: 'Wallet',
    feature: 'payroll.overview',
    children: payrollNavChildrenForRbac('SUPER_ADMIN', '/superadmin'),
  },
  {
    title: 'Recruitment & ATS',
    path: '/superadmin/recruitment',
    iconName: 'Briefcase',
    feature: 'recruitment.overview',
    children: recruitmentChildren('/superadmin'),
  },
  {
    title: 'Leads Management',
    path: '/superadmin/leads',
    iconName: 'Megaphone',
    feature: 'leads.overview',
    children: leadsNavChildrenForRbac('SUPER_ADMIN', '/superadmin'),
  },
  salesLeadsNavItem('/superadmin'),
  {
    title: 'Office Calendar',
    path: '/superadmin/calendar',
    iconName: 'CalendarRange',
    feature: 'calendar.view',
    children: calendarNavChildrenForRbac('SUPER_ADMIN', '/superadmin'),
  },
  // {
  //   title: 'Performance Management',
  //   path: '/superadmin/performance',
  //   iconName: 'Target',
  // },
  // {
  //   title: 'Organization Settings',
  //   path: '/superadmin/organization-settings',
  //   iconName: 'Building',
  // },
]

const hrAdminNav: RoleNavItem[] = [
  { title: 'Dashboard', path: '/hradmin/dashboard', iconName: 'LayoutDashboard' },
  {
    title: 'Worksheet',
    path: '/hradmin/worksheet',
    iconName: 'ClipboardList',
    feature: 'worksheet.own',
    children: [
      {
        title: 'My Worksheet',
        path: '/hradmin/worksheet',
        feature: 'worksheet.own',
      },
      {
        title: 'All Worksheets',
        path: '/hradmin/worksheet/team',
        feature: 'worksheet.readAll',
      },
      {
        title: 'EOD requests',
        path: '/hradmin/worksheet/requests',
        feature: 'worksheet.readAll',
      },
      {
        title: 'Worksheet Settings',
        path: '/hradmin/worksheet/settings',
        feature: 'worksheet.settings',
      },
    ],
  },
  {
    title: 'User Management',
    path: '/hradmin/users',
    iconName: 'Users',
    feature: 'module.users',
  },
  {
    title: 'Employee Management',
    path: '/hradmin/employees',
    iconName: 'UserCog',
    feature: 'employee.overview',
    children: [
      {
        title: 'Employee Overview',
        path: '/hradmin/employees',
        feature: 'employee.overview',
      },
      {
        title: 'Employee Directory',
        path: '/hradmin/employees/directory',
        feature: 'employee.directory',
      },
      {
        title: 'Add Employee',
        path: '/hradmin/employees/add',
        feature: 'employee.registration.edit',
      },
      {
        title: 'Organisation Onboarding',
        path: '/hradmin/organisation-onboarding',
        feature: 'onboarding.list',
      },
    ],
  },
  {
    title: 'Departments',
    path: '/hradmin/departments',
    iconName: 'Building2',
    feature: 'employee.organization.view',
  },
  // {
  //   title: 'Designations',
  //   path: '/hradmin/designations',
  //   iconName: 'BadgeCheck',
  //   feature: 'employee.organization.view',
  // },
  {
    title: 'Recruitment & ATS',
    path: '/hradmin/recruitment',
    iconName: 'Briefcase',
    feature: 'recruitment.overview',
    children: recruitmentChildren('/hradmin'),
  },
  {
    title: 'Employee Documents',
    path: '/hradmin/documents',
    iconName: 'FileText',
    feature: 'employee.documents.view',
  },
  {
    title: 'Attendance Management',
    path: '/hradmin/attendance',
    iconName: 'ClipboardList',
    feature: 'attendance.overview',
    children: attendanceChildren('/hradmin'),
  },
  {
    title: 'Leave Management',
    path: '/hradmin/leave',
    iconName: 'CalendarDays',
    children: leaveNavChildrenForRbac('HR_ADMIN', '/hradmin'),
  },
  {
    title: 'Payroll Management',
    path: '/hradmin/payroll',
    iconName: 'Wallet',
    feature: 'payroll.overview',
    children: payrollNavChildrenForRbac('HR_ADMIN', '/hradmin'),
  },
  {
    title: 'Leads Management',
    path: '/hradmin/leads',
    iconName: 'Megaphone',
    feature: 'leads.overview',
    children: leadsNavChildrenForRbac('HR_ADMIN', '/hradmin'),
  },
  salesLeadsNavItem('/hradmin'),
  {
    title: 'Office Calendar',
    path: '/hradmin/calendar',
    iconName: 'CalendarRange',
    feature: 'calendar.view',
    children: calendarNavChildrenForRbac('HR_ADMIN', '/hradmin'),
  },
  // {
  //   title: 'Performance Management',
  //   path: '/hradmin/performance',
  //   iconName: 'Target',
  // },
  // {
  //   title: 'Reports & Analytics',
  //   path: '/hradmin/reports',
  //   iconName: 'BarChart3',
  // },
  // {
  //   title: 'Organization Settings',
  //   path: '/hradmin/organization-settings',
  //   iconName: 'Building',
  // },
]

const managerNav: RoleNavItem[] = [
  {
    title: 'Dashboard',
    path: '/manager/dashboard',
    iconName: 'LayoutDashboard',
    feature: 'dashboard.hr',
  },
  {
    title: 'Employees',
    path: '/manager/employees',
    iconName: 'Users',
    feature: 'employee.overview',
    children: [
      {
        title: 'Employee Overview',
        path: '/manager/employees',
        feature: 'employee.overview',
      },
      {
        title: 'Employee Directory',
        path: '/manager/employees/directory',
        feature: 'employee.directory',
      },
    ],
  },
  {
    title: 'Add Employee',
    path: '/manager/employees/add',
    iconName: 'UserPlus',
    feature: 'employee.registration.edit',
  },
  // Hidden for Manager — documents & departments stay with HR Admin / Super Admin.
  // {
  //   title: 'Employee Documents',
  //   path: '/manager/documents',
  //   iconName: 'FileText',
  //   feature: 'employee.documents.view',
  // },
  // {
  //   title: 'Departments',
  //   path: '/manager/departments',
  //   iconName: 'Building2',
  //   feature: 'employee.organization.view',
  // },
  {
    title: 'Attendance',
    path: '/manager/attendance',
    iconName: 'ClipboardList',
    feature: 'attendance.overview',
    children: attendanceChildren('/manager', { includeSettings: false }),
  },
  {
    title: 'Leave Management',
    path: '/manager/leave',
    iconName: 'CalendarDays',
    children: leaveNavChildrenForRbac('MANAGER', '/manager'),
  },
  {
    title: 'Onboarding',
    path: '/hr/employees/add',
    iconName: 'UserRoundPlus',
    feature: 'employee.registration.edit',
  },
  { title: 'Offboarding', path: '/hr/offboarding', iconName: 'UserRoundMinus' },
  {
    title: 'Request',
    path: '/manager/support/admin-requests',
    iconName: 'Headphones',
    feature: 'support.adminRequests',
  },
  {
    title: 'Worksheet',
    path: '/manager/worksheet',
    iconName: 'ClipboardList',
    feature: 'worksheet.own',
    children: [
      {
        title: 'My Worksheet',
        path: '/manager/worksheet',
        feature: 'worksheet.own',
      },
      {
        title: 'Team Worksheets',
        path: '/manager/worksheet/team',
        feature: 'worksheet.team',
      },
    ],
  },
  {
    title: 'Internal Jobs',
    path: '/manager/recruitment/jobs',
    iconName: 'Briefcase',
    feature: 'recruitment.jobs',
    children: internalJobsNavChildren('/manager'),
  },
  {
    title: 'Leads Management',
    path: '/manager/leads',
    iconName: 'Megaphone',
    feature: 'leads.my',
    children: leadsNavChildrenForRbac('MANAGER', '/manager'),
  },
  salesLeadsNavItem('/manager'),
  {
    title: 'Employee Reports',
    path: '/manager/reports',
    iconName: 'BarChart3',
  },
  {
    title: 'Office Calendar',
    path: '/manager/calendar',
    iconName: 'CalendarRange',
    feature: 'calendar.view',
    children: calendarNavChildrenForRbac('MANAGER', '/manager'),
  },
]

const employeeNav: RoleNavItem[] = [
  {
    title: 'Dashboard',
    path: '/employee/dashboard',
    iconName: 'LayoutDashboard',
  },
  {
    title: 'My Profile',
    path: '/employee/profile',
    iconName: 'UserRound',
    feature: 'employee.profile.own',
  },
  {
    title: 'My Attendance',
    path: '/employee/attendance',
    iconName: 'ClipboardList',
    feature: 'attendance.my',
  },
  {
    title: 'Worksheet',
    path: '/employee/worksheet',
    iconName: 'FileText',
    feature: 'worksheet.own',
  },
  // Hidden for now — biometric punch-first flow; re-enable when needed.
  // {
  //   title: 'Check In / Check Out',
  //   path: '/employee/check-in',
  //   iconName: 'Clock',
  //   feature: 'attendance.checkIn',
  // },
  // {
  //   title: 'Attendance Corrections',
  //   path: '/employee/attendance/corrections',
  //   iconName: 'ClipboardList',
  //   feature: 'attendance.corrections',
  // },
  {
    title: 'My Regularization Requests',
    path: '/employee/attendance/regularization',
    iconName: 'ClipboardList',
    feature: 'attendance.regularization.my',
  },
  {
    title: 'Leave Management',
    path: '/employee/leave',
    iconName: 'CalendarDays',
    children: employeeLeaveNavChildren(),
  },
  {
    title: 'Payroll Management',
    path: '/employee/payslips',
    iconName: 'Wallet',
    feature: 'payroll.payslips.self',
    children: employeePayrollNavChildren(),
  },
  {
    title: 'Leads Management',
    path: '/employee/leads',
    iconName: 'Megaphone',
    feature: 'leads.my',
    children: employeeLeadsNavChildren(),
  },
  {
    title: 'My Sales Leads',
    path: '/employee/sales-leads',
    iconName: 'Handshake',
    feature: 'salesLeads.view',
    children: [
      { title: 'My Leads', path: '/employee/sales-leads/my', feature: 'salesLeads.my' },
      { title: 'Bulk Uploads', path: '/employee/sales-leads/uploads', feature: 'salesLeads.upload' },
    ],
  },
  {
    title: 'Internal Jobs',
    path: '/employee/recruitment/jobs',
    iconName: 'Briefcase',
    feature: 'recruitment.jobs',
    children: internalJobsNavChildren('/employee'),
  },
  {
    title: 'Office Calendar',
    path: '/employee/calendar',
    iconName: 'CalendarRange',
    feature: 'calendar.view',
    children: employeeCalendarNavChildren(),
  },
  // TODO: re-enable Announcements when that module is ready.
  // {
  //   title: 'Announcements',
  //   path: '/employee/announcements',
  //   iconName: 'Megaphone',
  // },
]

export const ROLE_UI_CONFIG: Record<BackendRoleCode, RoleUiConfig> = {
  SUPER_ADMIN: {
    roleCode: 'SUPER_ADMIN',
    routePrefix: ROLE_ROUTE_MAP.SUPER_ADMIN,
    label: 'Super Admin',
    navigation: superAdminNav,
  },
  HR_ADMIN: {
    roleCode: 'HR_ADMIN',
    routePrefix: ROLE_ROUTE_MAP.HR_ADMIN,
    label: 'HR Admin',
    navigation: hrAdminNav,
  },
  MANAGER: {
    roleCode: 'MANAGER',
    routePrefix: ROLE_ROUTE_MAP.MANAGER,
    label: 'Manager',
    navigation: managerNav,
  },
  EMPLOYEE: {
    roleCode: 'EMPLOYEE',
    routePrefix: ROLE_ROUTE_MAP.EMPLOYEE,
    label: 'Employee',
    navigation: employeeNav,
  },
}

export function getRoleUiConfig(roleCode: BackendRoleCode): RoleUiConfig {
  return ROLE_UI_CONFIG[roleCode]
}
