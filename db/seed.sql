-- Fictional exercise data; existing A2 property identifiers are preserved.
INSERT INTO agents (id,name,email) VALUES
('11111111-1111-4111-8111-000000000001','Temirgaliyev Nurassyl','nurassyl@example.test'),
('11111111-1111-4111-8111-000000000002','Aigerim Demo','aigerim@example.test'),
('11111111-1111-4111-8111-000000000003','Alina Demo','alina@example.test'),
('11111111-1111-4111-8111-000000000004','Dias Demo','dias@example.test'),
('11111111-1111-4111-8111-000000000005','Dana Demo','dana@example.test')
ON CONFLICT (id) DO NOTHING;

INSERT INTO properties (id,agent_id,title,type,city,address,area_m2,rooms,price,deal_type,description,created_at,updated_at) VALUES
('a1f2c3d4-1001-4b8e-9a10-000000000001','11111111-1111-4111-8111-000000000001','Modern 2-Room Apartment near Expo','apartment','Astana','Mangilik El Avenue',64.5,2,38500000,'sale','Bright corner apartment with panoramic windows on Mangilik El Avenue. Listed by Temirgaliyev Nurassyl, SE-2523, Student ID: configured locally.','2026-10-05T09:15:00.000Z','2026-10-05T09:15:00.000Z'),
('a1f2c3d4-1002-4b8e-9a10-000000000002','11111111-1111-4111-8111-000000000002','Cozy Studio in Esil District','apartment','Astana','Esil district',32,0,210000,'rent','Fully furnished studio apartment close to Nazarbayev University and Botanical Garden. Utilities included.','2026-10-12T14:30:00.000Z','2026-10-12T14:30:00.000Z'),
('a1f2c3d4-1003-4b8e-9a10-000000000003','11111111-1111-4111-8111-000000000003','Family House with Garden in Medeu','house','Almaty','Medeu district, Almaty',210,5,145000000,'sale','Two-story brick house with private yard, garage for two cars, and mountain views.','2026-10-18T11:00:00.000Z','2026-10-18T11:00:00.000Z'),
('a1f2c3d4-1004-4b8e-9a10-000000000004','11111111-1111-4111-8111-000000000004','Class A Office Suite on Dostyk','office','Almaty','Dostyk Avenue',135.5,4,950000,'rent','Open-plan business office with meeting room, server closet, and underground parking access.','2026-11-02T08:45:00.000Z','2026-11-02T08:45:00.000Z'),
('a1f2c3d4-1005-4b8e-9a10-000000000005','11111111-1111-4111-8111-000000000005','Spacious 3-Room Flat at Highvill','apartment','Astana','Highvill, Astana',108,3,76000000,'sale','Smart-home equipped residence with underground parking, concierge, and quiet courtyard.','2026-11-09T16:20:00.000Z','2026-11-09T16:20:00.000Z'),
('a1f2c3d4-1006-4b8e-9a10-000000000006','11111111-1111-4111-8111-000000000001','Townhouse in Karatau District','house','Shymkent','Karatau district',168,4,62000000,'sale','Modern townhouse with terrace, solar water heating, and gated neighborhood security.','2026-11-15T10:10:00.000Z','2026-11-15T10:10:00.000Z'),
('a1f2c3d4-1007-4b8e-9a10-000000000007','11111111-1111-4111-8111-000000000002','IT Hub Coworking Office Floor','office','Astana','Astana Hub',290,6,1850000,'rent','Ready-to-move office near Astana Hub with high-speed fiber, kitchen lounge, and phone booths.','2026-11-21T13:05:00.000Z','2026-11-21T13:05:00.000Z'),
('a1f2c3d4-1008-4b8e-9a10-000000000008','11111111-1111-4111-8111-000000000003','Renovated 1-Room Flat Downtown','apartment','Karaganda','Central Park, Karaganda',41.2,1,18500000,'sale','Freshly renovated apartment near Central Park with new plumbing and balcony.','2026-11-29T12:00:00.000Z','2026-11-29T12:00:00.000Z'),
('a1f2c3d4-1009-4b8e-9a10-000000000009','11111111-1111-4111-8111-000000000004','Lakeside Cottage in Burabay','house','Burabay','Burabay',140,3,480000,'rent','Timber vacation house surrounded by pine trees, ideal for seasonal or long-term rental.','2026-12-03T15:40:00.000Z','2026-12-03T15:40:00.000Z'),
('a1f2c3d4-1010-4b8e-9a10-000000000010','11111111-1111-4111-8111-000000000005','Compact Commercial Office in Center','office','Atyrau','Atyrau city center',58,2,34000000,'sale','Street-facing office suitable for consultancy, accounting, or law practice with separate entrance.','2026-12-10T09:00:00.000Z','2026-12-10T09:00:00.000Z')
ON CONFLICT (id) DO NOTHING;

INSERT INTO viewings(id,property_id,agent_id,client_email,scheduled_at) VALUES
('22222222-2222-4222-8222-000000000001','a1f2c3d4-1001-4b8e-9a10-000000000001','11111111-1111-4111-8111-000000000001','client1@example.test','2027-01-10T14:00:00+05:00'),
('22222222-2222-4222-8222-000000000002','a1f2c3d4-1001-4b8e-9a10-000000000001','11111111-1111-4111-8111-000000000002','client2@example.test','2027-01-11T14:00:00+05:00'),
('22222222-2222-4222-8222-000000000003','a1f2c3d4-1002-4b8e-9a10-000000000002','11111111-1111-4111-8111-000000000001','client3@example.test','2027-01-12T14:00:00+05:00'),
('22222222-2222-4222-8222-000000000004','a1f2c3d4-1003-4b8e-9a10-000000000003','11111111-1111-4111-8111-000000000003','client4@example.test','2027-01-13T14:00:00+05:00'),
('22222222-2222-4222-8222-000000000005','a1f2c3d4-1004-4b8e-9a10-000000000004','11111111-1111-4111-8111-000000000004','client5@example.test','2027-01-14T14:00:00+05:00'),
('22222222-2222-4222-8222-000000000006','a1f2c3d4-1005-4b8e-9a10-000000000005','11111111-1111-4111-8111-000000000005','client6@example.test','2027-01-15T14:00:00+05:00')
ON CONFLICT (id) DO NOTHING;

UPDATE properties p SET viewing_count = (SELECT count(*) FROM viewings v WHERE v.property_id=p.id);
