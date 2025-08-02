# Micro-Finance Banking System

A comprehensive banking system with internet banking capabilities, designed specifically for group-based financial services common in Kenya. The system handles self-help groups, women groups, youth groups, and business entities with modern banking features.

## Features

### Group Management

- **Self-Help Groups**: Traditional Kenyan group savings and lending
- **Women Groups**: Specialized financial services for women empowerment
- **Youth Groups**: Financial services tailored for young entrepreneurs
- **Business Groups**: Corporate and SME banking services

### Banking Features

- **Individual Accounts**: Each group member has their own account
- **Group Accounts**: Shared accounts for group activities
- **Savings Management**: Regular savings during weekly meetings
- **Loan Management**: Individual and group loans with loan officers
- **Meeting Scheduling**: Weekly meetings with attendance tracking
- **Internet Banking**: Modern web interface for all operations

### Technical Stack

- **Frontend**: React 18, Bootstrap 5, React Router
- **Backend**: Node.js, Express.js, SQLite3
- **Authentication**: JWT-based secure authentication
- **Real-time**: WebSocket for live updates

## Installation

1. Clone the repository
2. Install dependencies:
   ```bash
   npm run install-all
   ```
3. Start development servers:
   ```bash
   npm run dev
   ```

## Group Types in Kenya

### Self-Help Groups (SHGs)

- Weekly meetings with mandatory attendance
- Regular savings contributions
- Group-based lending decisions
- Social support and networking

### Women Groups

- Empowerment-focused financial services
- Gender-specific loan products
- Business development support
- Leadership training programs

### Youth Groups

- Entrepreneurship support
- Technology-driven banking
- Mentorship programs
- Innovation-focused lending

## Database Schema

The system uses SQLite3 with the following main entities:

- Users (Members, Loan Officers, Admins)
- Groups (SHGs, Women Groups, Youth Groups)
- Accounts (Individual, Group, Business)
- Loans (Individual, Group, Business)
- Meetings (Weekly, Special)
- Transactions (Deposits, Withdrawals, Transfers)

## API Endpoints

### Authentication

- POST /api/auth/login
- POST /api/auth/register
- POST /api/auth/logout

### Groups

- GET /api/groups
- POST /api/groups
- GET /api/groups/:id
- PUT /api/groups/:id

### Accounts

- GET /api/accounts
- POST /api/accounts
- GET /api/accounts/:id
- PUT /api/accounts/:id

### Loans

- GET /api/loans
- POST /api/loans
- GET /api/loans/:id
- PUT /api/loans/:id

### Meetings

- GET /api/meetings
- POST /api/meetings
- GET /api/meetings/:id
- PUT /api/meetings/:id

## Security Features

- JWT-based authentication
- Role-based access control
- Encrypted password storage
- Session management
- Input validation and sanitization

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License
