# 회의실 예약 시스템

Vue 3 + Express + PostgreSQL 기반의 회의실 예약 시스템입니다.

## 기능

- 🔐 사용자 인증 (로그인/회원가입)
- 🏢 회의실 등록 및 관리
- 📅 30분 단위 타임슬롯 예약
- 📋 내 예약 조회 및 취소

## 기술 스택

- **Frontend**: Vue 3 + Vite + Pinia + Tailwind CSS
- **Backend**: Node.js + Express + Sequelize
- **Database**: PostgreSQL 15
- **Infrastructure**: Docker Compose

## 시작하기

### 사전 요구사항

- Docker & Docker Compose
- Node.js 20+ (로컬 개발 시)

### Docker로 실행 (권장)

```bash
# 모든 서비스 시작
docker-compose up -d

# 로그 확인
docker-compose logs -f

# 서비스 중지
docker-compose down
```

### 접속 정보

| 서비스 | URL |
|--------|-----|
| Frontend | http://localhost:5173 |
| Backend API | http://localhost:3000/api |
| PostgreSQL | localhost:5432 |

### 테스트 계정

| 역할 | 이메일 | 비밀번호 |
|------|--------|----------|
| 관리자 | admin@company.com | admin123 |
| 사용자 | user1@company.com | test123 |
| 사용자 | user2@company.com | test123 |

## API 엔드포인트

### 인증
- `POST /api/auth/register` - 회원가입
- `POST /api/auth/login` - 로그인
- `GET /api/auth/me` - 내 정보 조회

### 회의실
- `GET /api/rooms` - 회의실 목록
- `POST /api/rooms` - 회의실 등록
- `PUT /api/rooms/:id` - 회의실 수정
- `DELETE /api/rooms/:id` - 회의실 삭제

### 예약
- `GET /api/reservations` - 예약 목록 (날짜별)
- `GET /api/reservations/my` - 내 예약 목록
- `POST /api/reservations` - 예약 생성
- `PUT /api/reservations/:id` - 예약 수정
- `DELETE /api/reservations/:id` - 예약 취소

## 프로젝트 구조

```
meeting-room-reservation/
├── docker-compose.yml
├── .env
├── frontend/
│   ├── src/
│   │   ├── api/           # API 클라이언트
│   │   ├── components/    # Vue 컴포넌트
│   │   ├── stores/        # Pinia 스토어
│   │   ├── views/         # 페이지 컴포넌트
│   │   └── utils/         # 유틸리티 함수
│   └── Dockerfile
├── backend/
│   ├── src/
│   │   ├── routes/        # API 라우트
│   │   ├── models/        # Sequelize 모델
│   │   ├── middleware/    # 미들웨어
│   │   └── config/        # 설정
│   └── Dockerfile
└── database/
    └── init/              # 초기화 SQL
```

## 로컬 개발

### Backend

```bash
cd backend
npm install
npm run dev
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## 환경 변수

`.env` 파일에서 설정 가능:

```env
DB_USER=postgres
DB_PASSWORD=postgres
DB_NAME=meeting_room_db
JWT_SECRET=your-secret-key
```
