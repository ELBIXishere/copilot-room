-- 회의실 예약 시스템 데이터베이스 초기화
-- PostgreSQL 15

-- btree_gist 확장 (시간 범위 중복 방지용)
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- 사용자 테이블
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    department VARCHAR(100),
    is_admin BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 회의실 테이블
CREATE TABLE rooms (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(255),
    capacity INTEGER NOT NULL DEFAULT 10,
    description TEXT,
    amenities JSONB DEFAULT '[]',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 예약 테이블 (30분 단위 타임슬롯)
CREATE TABLE reservations (
    id SERIAL PRIMARY KEY,
    room_id INTEGER NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- 날짜와 시간 (30분 단위)
    reservation_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    
    status VARCHAR(20) DEFAULT 'confirmed',
    attendees_count INTEGER DEFAULT 1,
    
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- 같은 회의실, 같은 날짜에 시간 중복 방지
    CONSTRAINT no_time_overlap EXCLUDE USING gist (
        room_id WITH =,
        reservation_date WITH =,
        tsrange(
            reservation_date + start_time,
            reservation_date + end_time
        ) WITH &&
    ) WHERE (status = 'confirmed')
);

-- 30분 단위 시간 체크 제약
ALTER TABLE reservations 
ADD CONSTRAINT valid_time_slot 
CHECK (
    EXTRACT(MINUTE FROM start_time) IN (0, 30) AND
    EXTRACT(MINUTE FROM end_time) IN (0, 30) AND
    start_time < end_time
);

-- 인덱스 생성
CREATE INDEX idx_reservations_date ON reservations(reservation_date);
CREATE INDEX idx_reservations_room_date ON reservations(room_id, reservation_date);
CREATE INDEX idx_reservations_user ON reservations(user_id);
CREATE INDEX idx_rooms_active ON rooms(is_active);

-- 기본 관리자 계정 생성 (비밀번호: admin123)
-- bcrypt hash for 'admin123'
INSERT INTO users (email, password_hash, name, department, is_admin) 
VALUES ('admin@company.com', '$2a$10$rQnM1.wP3VqPH8mKl8G5/.Gg0KLgQZR6IxdKVmJGqGQVKIrMZQqHi', '관리자', '시스템', true);

-- 테스트 사용자 생성 (비밀번호: test123)
INSERT INTO users (email, password_hash, name, department) 
VALUES 
('user1@company.com', '$2a$10$5K8GpCz7bQl6IqN.tZxn4OyFHqQH5fW6MkT3wE9G1VpPQI0Lzj3Uy', '김철수', '개발팀'),
('user2@company.com', '$2a$10$5K8GpCz7bQl6IqN.tZxn4OyFHqQH5fW6MkT3wE9G1VpPQI0Lzj3Uy', '이영희', '기획팀');

-- 기본 회의실 생성
INSERT INTO rooms (name, location, capacity, description, amenities) 
VALUES 
('대회의실 A', '3층 301호', 20, '대형 회의 및 프레젠테이션용', '["프로젝터", "화이트보드", "화상회의"]'),
('소회의실 B', '3층 302호', 8, '소규모 미팅용', '["TV 모니터", "화이트보드"]'),
('미팅룸 C', '2층 201호', 4, '1:1 미팅 및 인터뷰용', '["모니터"]');

-- 샘플 예약 데이터
INSERT INTO reservations (room_id, user_id, title, description, reservation_date, start_time, end_time)
VALUES 
(1, 2, '주간 개발 회의', '이번 주 개발 진행상황 공유', CURRENT_DATE, '09:00', '10:30'),
(2, 3, '기획 브레인스토밍', '신규 프로젝트 아이디어 회의', CURRENT_DATE, '14:00', '15:30');
