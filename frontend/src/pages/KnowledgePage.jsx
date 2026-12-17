import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BookOpen,
  CloudSun,
  Droplets,
  Leaf,
  ScanLine,
  Search,
  Sprout,
  X,
} from 'lucide-react';
import cropVegetablesImg from '../assets/images/crop-vegetables.jpg';
import cropGrainsImg from '../assets/images/crop-grains.jpg';
import cropFruitsImg from '../assets/images/crop-fruits.jpg';
import api from '../services/api';
import { PageSkeleton } from '../components/Skeletons';

const CATEGORY_IMAGES = {
  vegetables: cropVegetablesImg,
  grains: cropGrainsImg,
  fruits: cropFruitsImg,
};

const CATEGORIES = [
  'All',
  'Vegetables',
  'Grains & Cereals',
  'Fruits',
  'Cash Crops',
  'Spices & Herbs',
  'Flowers & Ornamentals',
  'Medicinal Plants',
];

export default function KnowledgePage() {
  const [crops, setCrops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [selectedCrop, setSelectedCrop] = useState(null);

  useEffect(() => {
    setLoading(true);
    api
      .get('/knowledge', { params: { category, search } })
      .then((res) => setCrops(res.data.crops || []))
      .catch(() => setCrops([]))
      .finally(() => setLoading(false));
  }, [category, search]);

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-forest-900">Crop Knowledge Library</h1>
          <p className="text-sm text-forest-700/80 mt-1">
            Curated agronomic guides for grains, vegetables, fruits, spices, flowers, and medicinal plants.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-emerald-600 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search crop or species..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-emerald-200 focus:border-emerald-600 outline-none text-sm"
          />
        </div>
      </div>

      {/* Category Feature Banner Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Vegetables & Spices', cat: 'Vegetables', img: cropVegetablesImg, sub: 'Tomato, Potato, Chilli, Brinjal, Onion' },
          { label: 'Grains & Cash Crops', cat: 'Grains & Cereals', img: cropGrainsImg, sub: 'Rice, Wheat, Maize, Sugarcane, Cotton' },
          { label: 'Fruits & Orchards', cat: 'Fruits', img: cropFruitsImg, sub: 'Banana, Mango, Coconut & Flowers' },
        ].map((card) => (
          <button
            key={card.label}
            onClick={() => setCategory(card.cat)}
            className="group relative h-36 rounded-2xl overflow-hidden text-left shadow-card border border-emerald-100"
          >
            <img
              src={card.img}
              alt={card.label}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-forest-950/90 via-forest-900/45 to-transparent" />
            <div className="relative z-10 h-full p-4 flex flex-col justify-end text-white">
              <p className="font-extrabold text-base">{card.label}</p>
              <p className="text-xs text-emerald-100/90">{card.sub}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
              category === c
                ? 'bg-forest-900 text-white border-forest-900'
                : 'bg-white text-forest-800 border-emerald-200 hover:border-emerald-400'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <PageSkeleton />
      ) : crops.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-emerald-100">
          <BookOpen className="w-8 h-8 mx-auto text-emerald-500 mb-2" />
          <p className="font-bold text-forest-900">No crops matched your filter</p>
          <p className="text-xs text-forest-700/75 mt-1">Try clearing the search bar or choosing All categories.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {crops.map((crop) => (
            <motion.div
              key={crop.id}
              whileHover={{ y: -3 }}
              onClick={() => setSelectedCrop(crop)}
              className="cursor-pointer bg-white rounded-2xl overflow-hidden border border-emerald-100 shadow-card hover:border-emerald-400 transition-all flex flex-col"
            >
              <div className="h-36 relative bg-cream-100">
                <img
                  src={CATEGORY_IMAGES[crop.image_key] || cropVegetablesImg}
                  alt={crop.crop_name}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-forest-900/85 text-sun-200 text-[11px] font-bold backdrop-blur-sm">
                  {crop.category}
                </span>
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                <div>
                  <h2 className="font-extrabold text-lg text-forest-900">{crop.crop_name}</h2>
                  <p className="text-xs italic text-emerald-700">{crop.scientific_name}</p>
                  <p className="text-xs text-forest-700/80 mt-2 line-clamp-2">{crop.description}</p>
                </div>
                <div className="pt-2 border-t border-emerald-50 flex items-center justify-between text-xs text-forest-700">
                  <span className="truncate max-w-[170px]">{crop.growing_season}</span>
                  <span className="font-bold text-emerald-700">View Guide →</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Crop Detail Modal */}
      <AnimatePresence>
        {selectedCrop && (
          <div
            onClick={() => setSelectedCrop(null)}
            className="fixed inset-0 z-50 bg-forest-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 shadow-2xl border border-emerald-100 space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    {selectedCrop.category}
                  </span>
                  <h2 className="text-2xl font-extrabold text-forest-900">{selectedCrop.crop_name}</h2>
                  <p className="text-sm italic text-forest-700/75">{selectedCrop.scientific_name}</p>
                </div>
                <button
                  onClick={() => setSelectedCrop(null)}
                  className="p-2 rounded-xl bg-cream-100 text-forest-900 hover:bg-emerald-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-sm text-forest-800 leading-relaxed">{selectedCrop.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-cream-50 border border-emerald-100">
                  <p className="font-bold text-forest-900 flex items-center gap-1.5 mb-1">
                    <CloudSun className="w-4 h-4 text-amber-600" /> Climate
                  </p>
                  <p className="text-forest-700">{selectedCrop.climate}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-cream-50 border border-emerald-100">
                  <p className="font-bold text-forest-900 flex items-center gap-1.5 mb-1">
                    <Sprout className="w-4 h-4 text-emerald-600" /> Soil Type
                  </p>
                  <p className="text-forest-700">{selectedCrop.soil_type}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-cream-50 border border-emerald-100">
                  <p className="font-bold text-forest-900 flex items-center gap-1.5 mb-1">
                    <Droplets className="w-4 h-4 text-sky-600" /> Water Needs
                  </p>
                  <p className="text-forest-700">{selectedCrop.water_needs}</p>
                </div>
                <div className="p-3.5 rounded-2xl bg-cream-50 border border-emerald-100">
                  <p className="font-bold text-forest-900 flex items-center gap-1.5 mb-1">
                    <Leaf className="w-4 h-4 text-emerald-700" /> Growing Season
                  </p>
                  <p className="text-forest-700">{selectedCrop.growing_season}</p>
                </div>
              </div>

              <div className="space-y-3 text-sm">
                <div>
                  <p className="font-bold text-forest-900 mb-1.5">Common Diseases to Watch</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCrop.common_diseases?.map((d) => (
                      <span
                        key={d}
                        className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200 text-xs font-medium"
                      >
                        {d}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
                  <p className="font-bold text-forest-900 mb-1">Fertilizer Guide</p>
                  <p className="text-xs text-forest-800 leading-relaxed">{selectedCrop.fertilizer_guide}</p>
                </div>
                <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200">
                  <p className="font-bold text-forest-900 mb-1">Irrigation Guide</p>
                  <p className="text-xs text-forest-800 leading-relaxed">{selectedCrop.irrigation_guide}</p>
                </div>
                <div className="p-4 rounded-2xl bg-sun-50 border border-sun-200">
                  <p className="font-bold text-forest-900 mb-1">Organic Care &amp; IPM</p>
                  <p className="text-xs text-forest-800 leading-relaxed">{selectedCrop.organic_care}</p>
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <Link
                  to="/detect"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
                >
                  <ScanLine className="w-4 h-4" />
                  Scan {selectedCrop.crop_name} Image
                </Link>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
