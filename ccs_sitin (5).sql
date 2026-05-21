-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: May 21, 2026 at 06:56 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.0.30

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `ccs_sitin`
--

-- --------------------------------------------------------

--
-- Table structure for table `admin`
--

CREATE TABLE `admin` (
  `id` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `password` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `admin`
--

INSERT INTO `admin` (`id`, `username`, `password`) VALUES
(1, 'admin', 'admin123');

-- --------------------------------------------------------

--
-- Table structure for table `announcements`
--

CREATE TABLE `announcements` (
  `id` int(11) NOT NULL,
  `message` text NOT NULL,
  `posted_by` varchar(100) NOT NULL DEFAULT 'Admin',
  `posted_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `announcements`
--

INSERT INTO `announcements` (`id`, `message`, `posted_by`, `posted_at`) VALUES
(2, 'HELLO CLASS!', 'Admin', '2026-05-19 21:15:23'),
(3, 'GOOD EVENING', 'Admin', '2026-05-19 21:15:26'),
(4, 'I AM UR NEW TEACHER', 'Admin', '2026-05-19 21:15:32');

-- --------------------------------------------------------

--
-- Table structure for table `feedback`
--

CREATE TABLE `feedback` (
  `id` int(11) NOT NULL,
  `student_id` varchar(20) NOT NULL,
  `sit_id` int(11) NOT NULL,
  `rating` tinyint(1) NOT NULL DEFAULT 0,
  `comment` text NOT NULL,
  `submitted_at` datetime NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `feedback`
--

INSERT INTO `feedback` (`id`, `student_id`, `sit_id`, `rating`, `comment`, `submitted_at`) VALUES
(3, '23790090', 0, 5, 'VERY GOOD!', '2026-05-20 02:51:04'),
(23, '23790090', 0, 5, 'GOOD WORK', '2026-05-20 02:59:26'),
(24, '23790090', 0, 5, 'NICE KA', '2026-05-20 02:59:34'),
(25, '23790090', 0, 5, 'NICE KA GO!', '2026-05-20 02:59:43'),
(26, '23123123', 0, 5, 'GOOD', '2026-05-20 03:04:07'),
(27, '23123123', 0, 5, 'WHAT A NICE!', '2026-05-20 03:04:14'),
(28, '237000', 0, 5, 'NICE KA BOSS', '2026-05-20 03:04:37'),
(29, '237000', 0, 5, '5 STAR KA SAKIN', '2026-05-20 03:04:43'),
(30, '23790090', 0, 5, 'GOOD!', '2026-05-20 19:47:31'),
(31, '123456', 0, 5, 'GOOD!', '2026-05-20 19:52:05'),
(32, '123456', 0, 5, 'GOOD!', '2026-05-20 19:52:20'),
(33, '23790090', 0, 5, 'GOODS', '2026-05-20 19:57:25'),
(34, '23790090', 0, 5, 'GOOD!', '2026-05-20 20:25:23'),
(35, '23790090', 0, 5, '10', '2026-05-20 20:35:56'),
(36, '23790090', 0, 5, 'HELLO!', '2026-05-21 01:23:10'),
(37, '23790090', 0, 5, 'GOODS', '2026-05-21 12:12:20'),
(38, '23790090', 0, 5, 'GOODS!', '2026-05-21 12:35:41');

-- --------------------------------------------------------

--
-- Table structure for table `reservations`
--

CREATE TABLE `reservations` (
  `id` int(11) NOT NULL,
  `student_id` varchar(20) NOT NULL,
  `student_name` varchar(255) NOT NULL,
  `lab` varchar(100) NOT NULL,
  `purpose` varchar(255) NOT NULL,
  `date` date NOT NULL,
  `time` time NOT NULL,
  `notes` text DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Pending',
  `created_at` datetime NOT NULL DEFAULT current_timestamp(),
  `pc_number` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `reservations`
--

INSERT INTO `reservations` (`id`, `student_id`, `student_name`, `lab`, `purpose`, `date`, `time`, `notes`, `status`, `created_at`, `pc_number`) VALUES
(2, '23123123', 'Joseph, Paradilla', '526', 'C Programming', '2026-05-20', '10:00:00', '', 'Approved', '2026-05-19 21:55:24', NULL),
(3, '23123123', 'Joseph, Paradilla', '526', 'C# Programming', '2026-05-20', '10:00:00', '', 'Approved', '2026-05-19 21:55:46', NULL),
(4, '123456', 'Sermonia, Carlo', '526', 'C# Programming', '2026-12-05', '22:00:00', '', 'Approved', '2026-05-20 19:52:38', NULL),
(5, '23790090', 'Eniong, Jude Emmanuel', 'Lab 526', 'C# Programming', '2026-05-20', '10:00:00', '', 'Approved', '2026-05-20 20:22:28', NULL),
(6, '23790090', 'Eniong, Jude Emmanuel', 'Lab 524', 'C Programming', '2026-05-21', '10:00:00', '', 'Approved', '2026-05-20 20:23:25', NULL),
(7, '123123', 'Jude, Emmanuel', 'Lab 530', 'C# Programming', '2026-05-21', '22:00:00', '', 'Approved', '2026-05-21 12:49:09', 3);

-- --------------------------------------------------------

--
-- Table structure for table `sitin_records`
--

CREATE TABLE `sitin_records` (
  `sit_id` int(11) NOT NULL,
  `student_id` varchar(20) NOT NULL,
  `student_name` varchar(255) NOT NULL,
  `purpose` varchar(255) NOT NULL,
  `lab` varchar(100) NOT NULL,
  `session_num` int(11) DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'Active',
  `date_in` datetime NOT NULL DEFAULT current_timestamp(),
  `date_out` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `sitin_records`
--

INSERT INTO `sitin_records` (`sit_id`, `student_id`, `student_name`, `purpose`, `lab`, `session_num`, `status`, `date_in`, `date_out`) VALUES
(2, '237123123', 'Ares, Aubry', 'ASP.Net Programming', '526', 30, 'Done', '2026-05-19 21:42:23', '2026-05-20 03:05:09'),
(3, '23790090', 'Eniong, Jude Emmanuel', 'C# Programming', '540', 30, 'Done', '2026-05-19 21:42:45', '2026-05-20 03:05:08'),
(4, '23123123', 'Joseph, Paradilla', 'Java Programming', '526', 30, 'Done', '2026-05-19 21:57:21', '2026-05-20 03:05:08'),
(5, '237000', 'Ares, Shyena', 'PHP Programming', '544', 30, 'Done', '2026-05-19 22:11:38', '2026-05-20 03:05:06'),
(6, '123123', 'Jude, Emmanuel', 'ASP.Net Programming', '530', 30, 'Active', '2026-05-21 12:50:12', NULL);

-- --------------------------------------------------------

--
-- Stand-in structure for view `sitin_with_feedback`
-- (See below for the actual view)
--
CREATE TABLE `sitin_with_feedback` (
`sit_id` int(11)
,`student_id` varchar(20)
,`student_name` varchar(255)
,`purpose` varchar(255)
,`lab` varchar(100)
,`session_num` int(11)
,`status` varchar(20)
,`date_in` datetime
,`date_out` datetime
,`has_feedback` int(1)
);

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `id` varchar(20) NOT NULL,
  `last_name` varchar(100) NOT NULL,
  `first_name` varchar(100) NOT NULL,
  `middle_name` varchar(100) DEFAULT '',
  `year_level` varchar(10) DEFAULT '',
  `course` varchar(100) DEFAULT '',
  `email` varchar(150) DEFAULT '',
  `address` varchar(255) DEFAULT '',
  `password` varchar(255) NOT NULL,
  `profile_pic` varchar(255) DEFAULT NULL,
  `sessions` int(11) NOT NULL DEFAULT 30,
  `points` int(11) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `last_name`, `first_name`, `middle_name`, `year_level`, `course`, `email`, `address`, `password`, `profile_pic`, `sessions`, `points`) VALUES
('123123', 'Jude', 'Emmanuel', 'Eniong', '3', 'AB English', 'ejude248@gmail.com', 'barangay labangon siomai sa tisa', '$2y$10$WN.KbiTi6ugv7GitzuGVO.4XzceQQp2bOCJYDxxifQaWLNggO0dI6', NULL, 29, 3),
('123456', 'Sermonia', 'Carlo', '', '3', 'Accountancy', 'carlosermoniathehokage@gmail.com', 'sitio kamagayan smoking area', '$2y$10$Yo/3JrLgIa1/mDD2os8CEO5pcYeEDkj2XHJEA1nxEh74dLkKUTYlm', 'profile_123456.webp', 30, 4),
('23123123', 'Joseph', 'Paradilla', 'Bading', '3', 'Hotel and Restaurant Management', 'josephparadilla@gmail.com', 'guadalupe cebu', '$2y$10$D4lhvHiveDxr7Aj65.bRAOQ4KSaT1P4hxaDZ.ILB3kwjLidsewOXq', NULL, 29, 0),
('231263', 'Licarding', 'Gianina', 'Zeus', '3', 'Computer Engineering', 'ulinataguyskaygazeussilicardo@gmail.com', 'barangay labangon siomai sa tisa', '$2y$10$YrWJKcrAfe2opqBWXT9wKu14jlZaehY/KXqScn6.f5WARYf3HQRpe', NULL, 30, 7),
('237000', 'Ares', 'Shyena', 'Morsua', '3', 'Accountancy', 'aresshyena@gmail.com', 'sitio kamagayan smoking area', '$2y$10$p7XCP2FpzcB.MMWP8Edf3enguO1L7HzotckVxOMGZRRq8sZSOahI2', NULL, 29, 0),
('237123123', 'Ares', 'Aubry', 'Morsua', '3', 'Civil Engineering', 'aubryares12@gmail.com', 'langub road guadalupe cebu city', '$2y$10$Rut1kkhyhAi0O6sAatFS/u.d6qdpBJW8jJOHcykeXTSzX7UaSuEsO', NULL, 29, 12),
('23790090', 'Eniong', 'Jude Emmanuel', 'Vallarta', '3', 'Naval Architecture and Marine Engineering', 'ejude248@gmail.com', 'sitio kamagayan smoking area', '$2y$10$yrQ4A40PaSnUSR/amggg2uLOH6/S5mI.Pa/U.LPg3z/Zlh1xui3n2', NULL, 29, 0);

-- --------------------------------------------------------

--
-- Structure for view `sitin_with_feedback`
--
DROP TABLE IF EXISTS `sitin_with_feedback`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `sitin_with_feedback`  AS SELECT `sr`.`sit_id` AS `sit_id`, `sr`.`student_id` AS `student_id`, `sr`.`student_name` AS `student_name`, `sr`.`purpose` AS `purpose`, `sr`.`lab` AS `lab`, `sr`.`session_num` AS `session_num`, `sr`.`status` AS `status`, `sr`.`date_in` AS `date_in`, `sr`.`date_out` AS `date_out`, if(`f`.`id` is not null,1,0) AS `has_feedback` FROM (`sitin_records` `sr` left join `feedback` `f` on(`f`.`sit_id` = `sr`.`sit_id`)) ;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `admin`
--
ALTER TABLE `admin`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Indexes for table `announcements`
--
ALTER TABLE `announcements`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `feedback`
--
ALTER TABLE `feedback`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_fb_sitin` (`sit_id`);

--
-- Indexes for table `reservations`
--
ALTER TABLE `reservations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_res_student` (`student_id`);

--
-- Indexes for table `sitin_records`
--
ALTER TABLE `sitin_records`
  ADD PRIMARY KEY (`sit_id`),
  ADD KEY `fk_sitin_student` (`student_id`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `admin`
--
ALTER TABLE `admin`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `announcements`
--
ALTER TABLE `announcements`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `feedback`
--
ALTER TABLE `feedback`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=39;

--
-- AUTO_INCREMENT for table `reservations`
--
ALTER TABLE `reservations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `sitin_records`
--
ALTER TABLE `sitin_records`
  MODIFY `sit_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `reservations`
--
ALTER TABLE `reservations`
  ADD CONSTRAINT `fk_res_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `sitin_records`
--
ALTER TABLE `sitin_records`
  ADD CONSTRAINT `fk_sitin_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE ON UPDATE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
