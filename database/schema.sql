-- TITANS - Universal AI Crop Disease Detection & Smart Agriculture Assistant
-- MySQL 5.7+ / 8.0+ Compatible Schema

CREATE DATABASE IF NOT EXISTS `titans_agriculture`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `titans_agriculture`;

-- 1. Users table
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(40) NOT NULL DEFAULT 'farmer',
  `farm_name` VARCHAR(150) DEFAULT NULL,
  `location` VARCHAR(150) DEFAULT NULL,
  `phone` VARCHAR(40) DEFAULT NULL,
  `preferred_language` VARCHAR(40) NOT NULL DEFAULT 'English',
  `bio` TEXT DEFAULT NULL,
  `reset_token` VARCHAR(128) DEFAULT NULL,
  `reset_token_expires_at` DATETIME DEFAULT NULL,
  `settings_json` JSON DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Crop detections table
CREATE TABLE IF NOT EXISTS `crop_detections` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `image_filename` VARCHAR(255) NOT NULL,
  `original_filename` VARCHAR(255) DEFAULT NULL,
  `image_mime` VARCHAR(64) DEFAULT NULL,
  `crop_hint` VARCHAR(100) DEFAULT NULL,
  `is_plant` TINYINT(1) NOT NULL DEFAULT 1,
  `crop_name` VARCHAR(120) NOT NULL DEFAULT 'Unknown',
  `plant_species` VARCHAR(160) DEFAULT NULL,
  `health_status` ENUM('Healthy', 'Diseased', 'Uncertain', 'Not a Plant') NOT NULL DEFAULT 'Uncertain',
  `confidence_score` DECIMAL(5,2) DEFAULT NULL,
  `uncertainty_note` TEXT DEFAULT NULL,
  `disease_name` VARCHAR(180) DEFAULT NULL,
  `severity` ENUM('None', 'Low', 'Moderate', 'High', 'Critical', 'Unknown') NOT NULL DEFAULT 'Unknown',
  `visible_symptoms` JSON DEFAULT NULL,
  `possible_causes` JSON DEFAULT NULL,
  `treatment` JSON DEFAULT NULL,
  `organic_remedies` JSON DEFAULT NULL,
  `prevention_methods` JSON DEFAULT NULL,
  `fertilizer_suggestions` JSON DEFAULT NULL,
  `irrigation_suggestions` JSON DEFAULT NULL,
  `summary` TEXT DEFAULT NULL,
  `ai_provider` VARCHAR(64) DEFAULT NULL,
  `ai_model` VARCHAR(120) DEFAULT NULL,
  `raw_ai_response` LONGTEXT DEFAULT NULL,
  `user_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_detections_user_created` (`user_id`, `created_at`),
  KEY `idx_detections_status` (`health_status`),
  CONSTRAINT `fk_detections_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Chat conversations table (supports both TITANS AI general chatbot & AI Assistant)
CREATE TABLE IF NOT EXISTS `chat_conversations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `mode` ENUM('general', 'assistant') NOT NULL DEFAULT 'general',
  `detection_id` INT UNSIGNED DEFAULT NULL,
  `title` VARCHAR(200) NOT NULL DEFAULT 'New Conversation',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_conv_user_mode` (`user_id`, `mode`, `updated_at`),
  CONSTRAINT `fk_conv_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_conv_detection`
    FOREIGN KEY (`detection_id`) REFERENCES `crop_detections` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Chat messages table
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `conversation_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `role` ENUM('user', 'assistant', 'system') NOT NULL,
  `content` LONGTEXT NOT NULL,
  `ai_provider` VARCHAR(64) DEFAULT NULL,
  `ai_model` VARCHAR(120) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_msg_conv` (`conversation_id`, `created_at`),
  KEY `idx_msg_user` (`user_id`),
  CONSTRAINT `fk_msg_conv`
    FOREIGN KEY (`conversation_id`) REFERENCES `chat_conversations` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_msg_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Crop knowledge library table
CREATE TABLE IF NOT EXISTS `crop_knowledge` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `crop_name` VARCHAR(120) NOT NULL,
  `scientific_name` VARCHAR(160) NOT NULL,
  `category` VARCHAR(80) NOT NULL,
  `climate` VARCHAR(160) DEFAULT NULL,
  `soil_type` VARCHAR(160) DEFAULT NULL,
  `water_needs` VARCHAR(160) DEFAULT NULL,
  `growing_season` VARCHAR(120) DEFAULT NULL,
  `common_diseases` JSON DEFAULT NULL,
  `fertilizer_guide` TEXT DEFAULT NULL,
  `irrigation_guide` TEXT DEFAULT NULL,
  `organic_care` TEXT DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `image_key` VARCHAR(64) DEFAULT 'vegetables',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_crop_knowledge_name` (`crop_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. User feedback table
CREATE TABLE IF NOT EXISTS `user_feedback` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `detection_id` INT UNSIGNED DEFAULT NULL,
  `rating` TINYINT UNSIGNED NOT NULL DEFAULT 5,
  `is_accurate` TINYINT(1) DEFAULT 1,
  `category` VARCHAR(64) DEFAULT 'detection',
  `comment` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_feedback_user` (`user_id`),
  CONSTRAINT `fk_feedback_user`
    FOREIGN KEY (`user_id`) REFERENCES `users` (`id`)
    ON DELETE CASCADE,
  CONSTRAINT `fk_feedback_detection`
    FOREIGN KEY (`detection_id`) REFERENCES `crop_detections` (`id`)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Seed initial Crop Knowledge Library entries
INSERT IGNORE INTO `crop_knowledge`
  (`crop_name`, `scientific_name`, `category`, `climate`, `soil_type`, `water_needs`, `growing_season`, `common_diseases`, `fertilizer_guide`, `irrigation_guide`, `organic_care`, `description`, `image_key`)
VALUES
  ('Tomato', 'Solanum lycopersicum', 'Vegetables', 'Warm temperate & tropical (20-28 C)', 'Well-drained sandy loam, pH 6.0-6.8', 'Moderate, consistent moisture', 'Year-round / Rabi & Kharif',
   '["Early Blight (Alternaria solani)", "Late Blight (Phytophthora infestans)", "Tomato Yellow Leaf Curl Virus", "Bacterial Spot"]',
   'Basal NPK 10:26:26 + well-rotted compost; split nitrogen top-dressing at flowering and fruit set; calcium nitrate to prevent blossom end rot.',
   'Drip irrigation every 2-3 days; avoid overhead wetting of foliage to curb fungal blight.',
   'Neem oil spray (3 ml/L) for whiteflies/aphids; Trichoderma viride soil drench; crop rotation every 3 seasons.',
   'High-value solanaceous vegetable sensitive to foliar blights and sap-sucking vectors; benefits from staking and mulching.', 'vegetables'),

  ('Potato', 'Solanum tuberosum', 'Vegetables', 'Cool temperate (15-22 C)', 'Loose, fertile sandy loam, pH 5.5-6.5', 'Moderate-high during tuber bulking', 'Rabi / Cool season',
   '["Late Blight", "Early Blight", "Black Scurf (Rhizoctonia)", "Common Scab"]',
   'Apply NPK 120:80:100 kg/ha; high potassium supports tuber starch accumulation and skin quality.',
   'Light, frequent irrigation during stolon initiation and tuberization; stop 10-14 days before harvest.',
   'Use certified disease-free seed tubers; copper oxychloride or Bacillus subtilis preventive sprays; earthing up ridges.',
   'Major tuber crop requiring cool nights for tuberization and strict monitoring for Phytophthora late blight in humid weather.', 'vegetables'),

  ('Rice', 'Oryza sativa', 'Grains & Cereals', 'Warm humid tropical/subtropical (22-32 C)', 'Clayey loam with good water retention, pH 5.5-7.0', 'High (flooded or AWD)', 'Kharif & Rabi',
   '["Rice Blast (Magnaporthe oryzae)", "Bacterial Leaf Blight", "Sheath Blight", "Brown Spot"]',
   'Split N application (basal, active tillering, panicle initiation); zinc sulfate where deficiency causes Khaira disease.',
   'Alternate Wetting and Drying (AWD) saves 20-30% water while maintaining yields; drain before harvest.',
   'Pseudomonas fluorescens seed treatment; silicon-rich rice husk ash strengthens culms against blast.',
   'Staple cereal crop; balanced nitrogen prevents lush canopy susceptibility to blast and brown planthopper.', 'grains'),

  ('Wheat', 'Triticum aestivum', 'Grains & Cereals', 'Cool, dry winter (12-24 C)', 'Well-drained clay loam, pH 6.0-7.5', 'Moderate (critical at CRI & grain fill)', 'Rabi',
   '["Yellow / Stripe Rust", "Leaf Rust", "Loose Smut", "Powdery Mildew"]',
   'NPK 120:60:40 kg/ha; half N + full P & K at sowing, remaining N at Crown Root Initiation (21 DAS).',
   'Irrigate at Crown Root Initiation, tillering, booting, flowering, and milking stages.',
   'Select rust-resistant varieties; Trichoderma seed dressing; timely sowing avoids terminal heat stress.',
   'Primary winter cereal crop; early detection of rust pustules prevents rapid windborne epidemic spread.', 'grains'),

  ('Maize', 'Zea mays', 'Grains & Cereals', 'Warm sunny climate (21-30 C)', 'Deep fertile loamy soil, pH 5.8-7.0', 'Moderate, critical at tasseling/silking', 'Kharif & Spring',
   '["Northern Corn Leaf Blight", "Downy Mildew", "Common Rust", "Stalk Rot"]',
   'High nitrogen feeder (120-150 kg N/ha in 3 splits); zinc boost improves cob filling.',
   'Ensure adequate moisture at knee-high, tasseling, silking, and grain-filling; avoid waterlogging.',
   'Intercrop with legumes; neem-based control for fall armyworm; remove infected crop debris.',
   'Versatile cereal crop sensitive to waterlogging at seedling stage and drought during pollination.', 'grains'),

  ('Banana', 'Musa acuminata', 'Fruits', 'Humid tropical (24-32 C)', 'Deep rich alluvial/loamy soil, pH 6.0-7.5', 'High, regular moisture', 'Year-round planting',
   '["Panama Wilt (Fusarium)", "Black Sigatoka", "Bunchy Top Virus", "Anthracnose"]',
   'High potassium & nitrogen (200g N, 50g P2O5, 300g K2O per plant/year) split over 4-6 doses + FYM.',
   'Drip fertigation daily or furrow irrigation every 4-7 days depending on evapotranspiration.',
   'Use tissue-cultured disease-free suckers; Pseudomonas soil application; remove and destroy Sigatoka-spotted leaves.',
   'Perennial herbaceous fruit crop requiring wind protection, rich organic matter, and strict sanitation against Panama wilt.', 'fruits'),

  ('Mango', 'Mangifera indica', 'Fruits', 'Tropical & subtropical dry-flowering (24-30 C)', 'Deep well-drained lateritic or alluvial loam', 'Low-moderate (dry spell aids flowering)', 'Perennial orchard',
   '["Powdery Mildew", "Anthracnose", "Mango Malformation", "Bacterial Canker"]',
   'Post-harvest pruning followed by FYM + NPK balanced by tree age; foliar micronutrient spray (Zn, B) before flowering.',
   'Withhold irrigation 2-3 months prior to flowering; irrigate every 10-15 days during fruit development.',
   'Wettable sulfur for powdery mildew; neem kernel extract for hoppers; orchard floor sanitation.',
   'King of fruits; dry weather during panicle emergence reduces anthracnose and powdery mildew.', 'fruits'),

  ('Coconut', 'Cocos nucifera', 'Fruits', 'Coastal humid tropics (25-32 C)', 'Sandy loam to coastal alluvium, pH 5.5-8.0', 'Consistent moisture, drought sensitive', 'Perennial',
   '["Bud Rot (Phytophthora)", "Root (Wilt) Disease", "Basal Stem Rot", "Leaf Blight"]',
   'Apply 500g N, 320g P2O5, 1200g K2O + 50 kg organic manure per palm/year in two splits plus boron.',
   'Basin or drip irrigation in summer (40-60 L/palm/day); mulching coconut husks conserves moisture.',
   'Crown cleaning before monsoon; Bordeaux paste for bud rot; Trichoderma-enriched coir pith compost.',
   'Long-lived plantation palm; potassium and organic mulching dramatically improve nut yield and drought resilience.', 'fruits'),

  ('Sugarcane', 'Saccharum officinarum', 'Cash Crops', 'Hot sunny tropics (26-34 C)', 'Deep fertile clay loam, pH 6.5-7.5', 'High during formative & grand growth', 'Spring / Adsali / Eksali',
   '["Red Rot", "Smut", "Wilt", "Grassy Shoot Disease"]',
   'High biomass crop: 250 kg N, 100 kg P2O5, 120 kg K2O/ha; green manuring boosts soil carbon.',
   'Furrow or drip irrigation every 7-10 days in summer; withhold 3-4 weeks prior to harvest for higher Brix.',
   'Hot-water / moist hot-air sett treatment (50 C); trash mulching; Trichoderma bio-fertilizer.',
   'High-sucrose industrial grass; Red Rot is the most destructive fungal threat, prevented via clean seed setts.', 'grains'),

  ('Cotton', 'Gossypium hirsutum', 'Cash Crops', 'Warm semi-arid with sunny harvest (25-35 C)', 'Deep black cotton soil (Vertisol) or loam', 'Moderate; sensitive to waterlogging', 'Kharif',
   '["Bacterial Blight", "Alternaria Leaf Spot", "Fusarium Wilt", "Cotton Leaf Curl Virus"]',
   'NPK 100:50:50 kg/ha; foliar magnesium sulfate & DAP at boll formation prevents leaf reddening.',
   'Critical stages: squaring, flowering, and boll development; avoid excess late irrigation.',
   'Pheromone traps & neem oil for bollworms/whiteflies; yellow sticky traps; clean field sanitation.',
   'Major fiber crop; integrated pest management preserves beneficial predators while suppressing sucking pests.', 'grains'),

  ('Groundnut', 'Arachis hypogaea', 'Cash Crops', 'Warm tropical (25-30 C)', 'Friable sandy loam, pH 6.0-7.0', 'Moderate; critical at pegging & pod fill', 'Kharif & Summer',
   '["Early & Late Leaf Spot (Tikka)", "Rust", "Collar Rot", "Stem Rot"]',
   'Low N starter (20-25 kg/ha), 40-50 kg P2O5, plus gypsum (400 kg/ha) at flowering for calcium-rich pod filling.',
   'Ensure soft, moist soil at pegging; avoid excess water during maturity to prevent pod sprouting.',
   'Rhizobium + Trichoderma seed inoculation; intercrop with pearl millet; neem cake soil incorporation.',
   'Nitrogen-fixing oilseed legume; calcium via gypsum at flowering directly governs kernel development.', 'vegetables'),

  ('Chilli', 'Capsicum annuum', 'Vegetables', 'Warm humid to dry (20-30 C)', 'Well-drained loamy soil rich in humus', 'Moderate, drip preferred', 'Kharif & Rabi',
   '["Anthracnose / Dieback", "Powdery Mildew", "Chilli Leaf Curl Virus", "Fusarium Wilt"]',
   'Balanced NPK + compost; foliar calcium and boron reduce flower drop and boost fruit shine.',
   'Frequent light irrigation; avoid stagnation which triggers Phytophthora root rot.',
   'Neem oil + garlic-chilli extract for thrips and mites (vectors of leaf curl); border crops of maize.',
   'High-value spice vegetable; thrips and mite management early in growth prevents viral leaf curl.', 'vegetables'),

  ('Brinjal', 'Solanum melongena', 'Vegetables', 'Warm climate (22-30 C)', 'Fertile deep sandy loam, pH 5.5-6.8', 'Moderate regular supply', 'Year-round',
   '["Phomopsis Blight", "Little Leaf (Phytoplasma)", "Bacterial Wilt", "Shoot & Fruit Borer"]',
   'Well-decomposed FYM + NPK 100:50:50 kg/ha; split nitrogen after initial fruit pickings.',
   'Irrigate every 4-5 days in summer and 8-10 days in cool weather.',
   'Pheromone traps for shoot & fruit borer; graft onto resistant Solanum torvum rootstock for bacterial wilt.',
   'Resilient tropical vegetable; sanitation of borer-infested shoots preserves yield without heavy chemical sprays.', 'vegetables'),

  ('Onion', 'Allium cepa', 'Vegetables', 'Mild cool vegetative, warm dry bulb maturity', 'Friable sandy loam, pH 6.0-7.0', 'Frequent shallow irrigation', 'Kharif & Rabi',
   '["Purple Blotch", "Stemphylium Blight", "Downy Mildew", "Basal Rot"]',
   'NPK 100:50:50 kg/ha + sulfur (30 kg/ha) which enhances bulb pungency and storage life.',
   'Shallow roots need light irrigation every 5-7 days; stop irrigation 15 days before harvest for curing.',
   'Raised beds for drainage; Trichoderma soil application; neem oil for onion thrips.',
   'Essential bulb crop; sulfur nutrition and proper field curing after harvest prevent storage rots.', 'vegetables'),

  ('Turmeric', 'Curcuma longa', 'Spices & Herbs', 'Warm humid tropics (20-30 C)', 'Well-drained sandy or clay loam, pH 5.0-7.5', 'Moderate-high with good drainage', 'May-June planting (8-9 months)',
   '["Rhizome Rot (Pythium)", "Leaf Blotch (Taphrina)", "Leaf Spot (Colletotrichum)"]',
   'Heavy organic feeder: 25 t/ha FYM + neem cake + NPK 60:50:120 kg/ha in 3 splits.',
   'Sprinkler or drip irrigation; heavy mulching with green leaves reduces irrigation need and weed pressure.',
   'Treat seed rhizomes with Trichoderma viride; avoid waterlogging at all costs to prevent rhizome rot.',
   'Shade-tolerant spice rhizome; mulching and raised beds are crucial for plump, high-curcumin rhizomes.', 'vegetables'),

  ('Ginger', 'Zingiber officinale', 'Spices & Herbs', 'Warm humid with partial shade (22-30 C)', 'Deep loose humus-rich loam, pH 5.5-6.5', 'Consistent moisture, strict drainage', 'April-May planting',
   '["Soft Rot (Pythium)", "Bacterial Wilt (Ralstonia)", "Leaf Spot"]',
   'Organic compost + vermicompost + NPK 75:50:50 kg/ha; mulching twice after weeding.',
   'Maintain uniform soil moisture without saturation; raise beds 15-20 cm high.',
   'Hot-water rhizome treatment + Trichoderma/Pseudomonas drench; solarize beds prior to planting.',
   'High-value spice crop; soft rot can devastate beds if drainage or seed rhizome hygiene is neglected.', 'vegetables'),

  ('Rose', 'Rosa spp.', 'Flowers & Ornamentals', 'Mild temperate to subtropical (15-26 C)', 'Well-drained fertile loam, pH 6.0-6.8', 'Regular morning watering at root zone', 'Year-round / Autumn pruning',
   '["Black Spot (Diplocarpon)", "Powdery Mildew", "Downy Mildew", "Botrytis Blight"]',
   'Balanced rose feed (NPK 10:10:10) + bone meal and Epsom salt (magnesium) for rich blooms.',
   'Water early morning at soil level; wet leaves overnight invite Black Spot fungus.',
   'Baking soda + neem oil spray for powdery mildew; prune dead/crossing canes for airflow.',
   'Ornamental flower crop; morning root-zone watering and open canopy pruning prevent most foliar fungi.', 'fruits'),

  ('Tulsi (Holy Basil)', 'Ocimum tenuiflorum', 'Medicinal Plants', 'Warm tropical/subtropical (20-32 C)', 'Well-drained loamy soil, pH 6.0-7.5', 'Light-moderate', 'Spring / Monsoon',
   '["Powdery Mildew", "Leaf Spot (Cercospora)", "Root Rot"]',
   'Organic compost or vermicompost only; avoid synthetic pesticides on medicinal foliage.',
   'Water when topsoil dries slightly; tolerates brief dry spells better than soggy roots.',
   'Pinch flower spikes early to encourage lush leaf branching; diluted buttermilk or neem spray if mildewed.',
   'Aromatic medicinal herb prized for eugenol and adaptogenic leaves; thrives in full sun with organic nutrition.', 'vegetables');
