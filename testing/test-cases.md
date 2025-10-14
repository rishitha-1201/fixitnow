# FixItNow - System Validation Test Cases

## Test Case Overview
This document contains comprehensive test cases for system validation, UI testing using Selenium, and regression testing for the FixItNow service booking platform.

## Test Environment
- **Application**: FixItNow Service Booking Platform
- **Platform**: Web Application
- **Browser**: Chrome, Firefox, Edge
- **Testing Framework**: Selenium WebDriver
- **Test Date**: October 8, 2025

---

## 1. AUTHENTICATION MODULE TEST CASES

### TC-AUTH-001: User Registration - Valid Data
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-AUTH-001 |
| **Description** | Verify user can register with valid credentials |
| **Priority** | High |
| **Module** | Authentication |
| **Preconditions** | User is on registration page |
| **Test Steps** | 1. Navigate to /register<br>2. Enter valid first name<br>3. Enter valid last name<br>4. Enter valid email<br>5. Enter valid password (min 6 chars)<br>6. Enter valid phone number<br>7. Select role (User/Provider)<br>8. Click Register button |
| **Expected Result** | User successfully registered and redirected to dashboard |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-AUTH-002: User Registration - Invalid Email
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-AUTH-002 |
| **Description** | Verify registration fails with invalid email format |
| **Priority** | High |
| **Module** | Authentication |
| **Preconditions** | User is on registration page |
| **Test Steps** | 1. Navigate to /register<br>2. Enter valid first name<br>3. Enter valid last name<br>4. Enter invalid email (e.g., "invalid-email")<br>5. Enter valid password<br>6. Enter valid phone number<br>7. Click Register button |
| **Expected Result** | Error message displayed: "Please provide a valid email" |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-AUTH-003: User Registration - Short Password
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-AUTH-003 |
| **Description** | Verify registration fails with password less than 6 characters |
| **Priority** | High |
| **Module** | Authentication |
| **Preconditions** | User is on registration page |
| **Test Steps** | 1. Navigate to /register<br>2. Enter valid first name<br>3. Enter valid last name<br>4. Enter valid email<br>5. Enter password with less than 6 characters<br>6. Enter valid phone number<br>7. Click Register button |
| **Expected Result** | Error message displayed: "Password must be at least 6 characters long" |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-AUTH-004: User Login - Valid Credentials
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-AUTH-004 |
| **Description** | Verify user can login with valid credentials |
| **Priority** | High |
| **Module** | Authentication |
| **Preconditions** | User has registered account |
| **Test Steps** | 1. Navigate to /login<br>2. Enter registered email<br>3. Enter correct password<br>4. Click Login button |
| **Expected Result** | User successfully logged in and redirected to appropriate dashboard |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-AUTH-005: User Login - Invalid Credentials
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-AUTH-005 |
| **Description** | Verify login fails with invalid credentials |
| **Priority** | High |
| **Module** | Authentication |
| **Preconditions** | User is on login page |
| **Test Steps** | 1. Navigate to /login<br>2. Enter unregistered email or wrong email<br>3. Enter incorrect password<br>4. Click Login button |
| **Expected Result** | Error message displayed: "Invalid credentials" |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-AUTH-006: User Logout
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-AUTH-006 |
| **Description** | Verify user can logout successfully |
| **Priority** | Medium |
| **Module** | Authentication |
| **Preconditions** | User is logged in |
| **Test Steps** | 1. User is on any dashboard<br>2. Click Logout button/link<br>3. Confirm logout action |
| **Expected Result** | User logged out and redirected to home page |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

---

## 2. USER DASHBOARD TEST CASES

### TC-USER-001: Access User Dashboard
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-USER-001 |
| **Description** | Verify user can access user dashboard after login |
| **Priority** | High |
| **Module** | User Dashboard |
| **Preconditions** | User is logged in with 'user' role |
| **Test Steps** | 1. Login as user<br>2. Navigate to /user/dashboard |
| **Expected Result** | User dashboard loads with navigation menu, services, and booking options |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-USER-002: Browse Available Services
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-USER-002 |
| **Description** | Verify user can browse available services |
| **Priority** | High |
| **Module** | Services |
| **Preconditions** | User is logged in and on dashboard |
| **Test Steps** | 1. Login as user<br>2. Navigate to services section<br>3. View available service categories |
| **Expected Result** | Services displayed with categories like Plumbing, Electrical, etc. |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-USER-003: Book a Service
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-USER-003 |
| **Description** | Verify user can book a service |
| **Priority** | High |
| **Module** | Booking |
| **Preconditions** | User is logged in and services are available |
| **Test Steps** | 1. Login as user<br>2. Browse services<br>3. Select a service<br>4. Fill booking details<br>5. Submit booking request |
| **Expected Result** | Booking created successfully with confirmation message |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-USER-004: View Booking History
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-USER-004 |
| **Description** | Verify user can view their booking history |
| **Priority** | Medium |
| **Module** | Booking |
| **Preconditions** | User has made previous bookings |
| **Test Steps** | 1. Login as user<br>2. Navigate to booking history section<br>3. View list of previous bookings |
| **Expected Result** | List of previous bookings displayed with status and details |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

---

## 3. PROVIDER DASHBOARD TEST CASES

### TC-PROV-001: Access Provider Dashboard
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-PROV-001 |
| **Description** | Verify provider can access provider dashboard |
| **Priority** | High |
| **Module** | Provider Dashboard |
| **Preconditions** | User is logged in with 'provider' role |
| **Test Steps** | 1. Login as provider<br>2. Navigate to /provider/dashboard |
| **Expected Result** | Provider dashboard loads with job requests, earnings, and profile management |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-PROV-002: View Job Requests
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-PROV-002 |
| **Description** | Verify provider can view incoming job requests |
| **Priority** | High |
| **Module** | Job Management |
| **Preconditions** | Provider is logged in and has pending job requests |
| **Test Steps** | 1. Login as provider<br>2. Navigate to job requests section<br>3. View pending requests |
| **Expected Result** | List of pending job requests displayed with details |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-PROV-003: Accept Job Request
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-PROV-003 |
| **Description** | Verify provider can accept a job request |
| **Priority** | High |
| **Module** | Job Management |
| **Preconditions** | Provider has pending job requests |
| **Test Steps** | 1. Login as provider<br>2. View job requests<br>3. Click Accept on a job request<br>4. Confirm acceptance |
| **Expected Result** | Job status updated to accepted, notification sent to user |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

---

## 4. ADMIN DASHBOARD TEST CASES

### TC-ADMIN-001: Access Admin Dashboard
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-ADMIN-001 |
| **Description** | Verify admin can access admin dashboard |
| **Priority** | High |
| **Module** | Admin Dashboard |
| **Preconditions** | User is logged in with 'admin' role |
| **Test Steps** | 1. Login as admin<br>2. Navigate to /admin/dashboard |
| **Expected Result** | Admin dashboard loads with user management, analytics, and platform controls |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-ADMIN-002: View User Management
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-ADMIN-002 |
| **Description** | Verify admin can view and manage users |
| **Priority** | High |
| **Module** | User Management |
| **Preconditions** | Admin is logged in |
| **Test Steps** | 1. Login as admin<br>2. Navigate to user management section<br>3. View list of users |
| **Expected Result** | List of all users displayed with options to manage |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-ADMIN-003: View Platform Analytics
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-ADMIN-003 |
| **Description** | Verify admin can view platform analytics |
| **Priority** | Medium |
| **Module** | Analytics |
| **Preconditions** | Admin is logged in |
| **Test Steps** | 1. Login as admin<br>2. Navigate to analytics section<br>3. View platform statistics |
| **Expected Result** | Analytics dashboard with charts and statistics displayed |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

---

## 5. API TESTING TEST CASES

### TC-API-001: User Registration API
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-API-001 |
| **Description** | Test user registration API endpoint |
| **Priority** | High |
| **Module** | API |
| **Preconditions** | Server is running |
| **Test Steps** | 1. Send POST request to /api/auth/register<br>2. Include valid user data in request body<br>3. Check response status and data |
| **Expected Result** | Status 201, user created with JWT token |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-API-002: User Login API
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-API-002 |
| **Description** | Test user login API endpoint |
| **Priority** | High |
| **Module** | API |
| **Preconditions** | User exists in database |
| **Test Steps** | 1. Send POST request to /api/auth/login<br>2. Include valid credentials in request body<br>3. Check response status and data |
| **Expected Result** | Status 200, JWT token returned |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-API-003: Get Services API
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-API-003 |
| **Description** | Test get services API endpoint |
| **Priority** | High |
| **Module** | API |
| **Preconditions** | Services exist in database |
| **Test Steps** | 1. Send GET request to /api/services<br>2. Check response status and data |
| **Expected Result** | Status 200, array of services returned |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

---

## 6. SECURITY TEST CASES

### TC-SEC-001: Unauthorized Access Prevention
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-SEC-001 |
| **Description** | Verify unauthorized users cannot access protected routes |
| **Priority** | High |
| **Module** | Security |
| **Preconditions** | User is not logged in |
| **Test Steps** | 1. Try to access /user/dashboard without login<br>2. Try to access /provider/dashboard without login<br>3. Try to access /admin/dashboard without login |
| **Expected Result** | User redirected to login page or access denied message |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-SEC-002: Role-Based Access Control
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-SEC-002 |
| **Description** | Verify users can only access routes for their role |
| **Priority** | High |
| **Module** | Security |
| **Preconditions** | User is logged in with specific role |
| **Test Steps** | 1. Login as 'user' role<br>2. Try to access /admin/dashboard<br>3. Try to access provider-only features |
| **Expected Result** | Access denied, appropriate error message displayed |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

---

## 7. PERFORMANCE TEST CASES

### TC-PERF-001: Page Load Time
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-PERF-001 |
| **Description** | Verify page load times are acceptable |
| **Priority** | Medium |
| **Module** | Performance |
| **Preconditions** | Application is running |
| **Test Steps** | 1. Measure home page load time<br>2. Measure dashboard load time<br>3. Measure service browsing load time |
| **Expected Result** | Pages load within 3 seconds |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

### TC-PERF-002: Concurrent User Load
| Field | Value |
|-------|-------|
| **Test Case ID** | TC-PERF-002 |
| **Description** | Verify application handles multiple concurrent users |
| **Priority** | Medium |
| **Module** | Performance |
| **Preconditions** | Application is running |
| **Test Steps** | 1. Simulate 50 concurrent users<br>2. Perform login and booking operations<br>3. Monitor response times and errors |
| **Expected Result** | Application responds normally without errors |
| **Actual Result** | To be filled after execution |
| **Status** | Not Executed |

---

## Test Execution Summary

| Module | Total Test Cases | Passed | Failed | Not Executed | Pass Rate |
|--------|------------------|--------|--------|--------------|-----------|
| Authentication | 6 | 0 | 0 | 6 | 0% |
| User Dashboard | 4 | 0 | 0 | 4 | 0% |
| Provider Dashboard | 3 | 0 | 0 | 3 | 0% |
| Admin Dashboard | 3 | 0 | 0 | 3 | 0% |
| API Testing | 3 | 0 | 0 | 3 | 0% |
| Security | 2 | 0 | 0 | 2 | 0% |
| Performance | 2 | 0 | 0 | 2 | 0% |
| **Total** | **23** | **0** | **0** | **23** | **0%** |

---

## Notes for Test Execution
1. Update the "Actual Result" and "Status" fields after executing each test case
2. Document any bugs found with screenshots and steps to reproduce
3. For failed test cases, provide detailed failure analysis
4. Update the Test Execution Summary table after completing all tests