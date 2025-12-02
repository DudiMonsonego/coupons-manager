# Base44 App
# Family Voucher Management System

## Project Description
This application is a comprehensive family voucher management system designed to help households track, manage, and share various types of vouchers (e.g., discounts, gift cards, coupons). It simplifies the process of knowing what vouchers you have, their value, expiry dates, and who can use them within the family.

## Features
   **Voucher Management**: Add, edit, view, and archive vouchers with details like name, value, category, expiry date, code, and notes.
   **Family Groups**: Create and manage family groups, invite members, and assign roles (owner, admin, editor, viewer) to control permissions.
   **Personalized Notifications**: Receive email notifications for expiring vouchers, with customizable frequency (monthly, weekly, daily) for 	each family member. Immediate notifications are sent for new vouchers that are close to expiring.
 **Automatic Archiving**: Vouchers automatically move to an archive when they expire and can be restored if their expiry date is updated.  **Search and Filter**: Easily search and filter vouchers by name, code, category, status, value, and expiry period.
 **Responsive Design**: The application is fully responsive and optimized for both mobile and desktop devices.
  **User Authentication**: Secure user authentication and management handled by the Base44 platform.
  **PIN Protection**: Option to set up a PIN code for enhanced security upon app entry.

## Technology Stack
The application is built on the Base44 platform, utilizing:
*   **Frontend**: React, Tailwind CSS, TypeScript
*   **Backend**: Base44 Backend as a Service (for database, authentication, and serverless functions)
*   **Database**: Base44 Entities (Voucher, FamilyGroup, FamilyInvitation, VoucherNotification, TermsAcceptance, User)
*   **Integrations**: Email notifications via Base44's Core.SendEmail integration.

## How to Use
1.  **Login**: Access the application through your Google account.
2.  **Create/Join a Family**: If you're a new user, create a new family group or accept an invitation to join an existing one.
3.  **Add Vouchers**: Use the "Add Voucher" page to input details for your physical or digital vouchers. You can upload images and even upload SMS content to automatically extract details.
4.  **Manage Vouchers**: View your vouchers on the dashboard, filter them, edit their details, or archive them.
5.  **Notifications**: Set up your notification email and frequency in the settings to receive timely reminders for expiring vouchers.
6.  **Family Management**: Owners/Admins can invite new members and manage roles on the "Family" page.

## Backend Functions
The application leverages several backend functions for core processes:
*   `sendExpiryNotifications.js`: Runs periodically to check for expiring vouchers and send notifications to family members.
*   `checkNewVoucherNotification.js`: Triggers an immediate notification if a newly added voucher is close to its expiry date.
*   `archiveExpiredVouchers.js`: Automatically archives expired vouchers and restores re-validated ones daily.
*   `sendFamilyInvitationEmail.js`: Sends email invitations to new family members.
