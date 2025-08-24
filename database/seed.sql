-- Seed data for development and testing
USE expansion;

-- Insert sample clients
INSERT INTO clients (company_name, contact_email) VALUES
('TechCorp Solutions', 'admin@techcorp.com'),
('GlobalSoft Inc', 'contact@globalsoft.com'),
('InnovateLab', 'hello@innovatelab.com'),
('Digital Dynamics', 'info@digitaldynamics.com'),
('FutureTech Systems', 'admin@futuretech.com');

-- Insert sample users
INSERT INTO users (email, password_hash, role, client_id) VALUES
-- Admin users (password: admin123)
('admin@expanders360.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', NULL),
('superadmin@expanders360.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'admin', NULL),
-- Client users (password: client123)
('admin@techcorp.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', 1),
('contact@globalsoft.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', 2),
('hello@innovatelab.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', 3),
('info@digitaldynamics.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', 4),
('admin@futuretech.com', '$2a$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'client', 5);

-- Insert sample projects
INSERT INTO projects (client_id, country, services_needed, budget, status) VALUES
(1, 'United States', '["Software Development", "UI/UX Design"]', 100000.00, 'active'),
(2, 'Canada', '["Mobile Development", "QA Testing"]', 75000.00, 'active'),
(3, 'United Kingdom', '["DevOps", "Cloud Migration"]', 120000.00, 'planning'),
(4, 'Germany', '["Data Analytics", "AI/ML"]', 200000.00, 'active'),
(5, 'Australia', '["Web Development", "E-commerce"]', 50000.00, 'on_hold'),
(1, 'France', '["Blockchain Development"]', 150000.00, 'active'),
(2, 'Japan', '["IoT Development", "Security Testing"]', 180000.00, 'planning');

-- Insert sample vendors
INSERT INTO vendors (name, countries_supported, services_offered, rating, response_sla_hours) VALUES
('DevMasters Pro', '["United States", "Canada", "Mexico"]', '["Software Development", "Mobile Development", "UI/UX Design"]', 4.8, 24),
('GlobalTech Solutions', '["United States", "United Kingdom", "Germany", "France"]', '["Software Development", "DevOps", "Cloud Migration", "QA Testing"]', 4.5, 48),
('AgileMinds Inc', '["Canada", "United States"]', '["Mobile Development", "UI/UX Design", "QA Testing"]', 4.7, 12),
('CloudFirst Technologies', '["United Kingdom", "Germany", "Netherlands"]', '["DevOps", "Cloud Migration", "Security Testing"]', 4.9, 6),
('DataWorks Analytics', '["United States", "Germany", "Singapore"]', '["Data Analytics", "AI/ML", "Business Intelligence"]', 4.6, 72),
('WebCraft Studios', '["Australia", "New Zealand", "United States"]', '["Web Development", "E-commerce", "UI/UX Design"]', 4.4, 36),
('BlockChain Experts', '["United States", "Switzerland", "Singapore"]', '["Blockchain Development", "Smart Contracts", "Security Testing"]', 4.8, 24),
('IoT Innovators', '["Japan", "South Korea", "United States"]', '["IoT Development", "Mobile Development", "Security Testing"]', 4.5, 48),
('SecureCode Labs', '["United States", "United Kingdom", "Canada"]', '["Security Testing", "DevOps", "QA Testing"]', 4.9, 12),
('MobileFirst Dev', '["United States", "Canada", "Australia"]', '["Mobile Development", "UI/UX Design", "QA Testing"]', 4.3, 24);

-- Insert sample matches
INSERT INTO matches (project_id, vendor_id, score) VALUES
-- Project 1 (US, Software Development + UI/UX) matches
(1, 1, 95.5), -- DevMasters Pro (perfect match)
(1, 2, 88.2), -- GlobalTech Solutions
(1, 3, 82.7), -- AgileMinds Inc
(1, 10, 85.3), -- MobileFirst Dev

-- Project 2 (Canada, Mobile Development + QA Testing) matches  
(2, 1, 92.1), -- DevMasters Pro
(2, 3, 96.8), -- AgileMinds Inc (perfect match)
(2, 9, 87.4), -- SecureCode Labs
(2, 10, 89.6), -- MobileFirst Dev

-- Project 4 (Germany, Data Analytics + AI/ML) matches
(4, 2, 83.5), -- GlobalTech Solutions
(4, 5, 97.2), -- DataWorks Analytics (perfect match)

-- Project 6 (France, Blockchain Development) matches
(6, 2, 78.9), -- GlobalTech Solutions
(6, 7, 98.1), -- BlockChain Experts (perfect match)

-- Project 7 (Japan, IoT Development + Security Testing) matches
(7, 8, 94.7), -- IoT Innovators (perfect match)
(7, 9, 91.3); -- SecureCode Labs
