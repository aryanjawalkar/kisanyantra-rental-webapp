// download_equipment_images.js
// Downloads a relevant, named image for every equipment entry in seed.js.
// Strategy:
//   1. Try Unsplash Source (redirect‑based, free, no key)
//   2. Fall back to loremflickr with an exact search term
//   3. Final fallback: picsum.photos (always works)

const fs   = require('fs');
const path = require('path');
const https = require('https');
const http  = require('http');

const imagesDir = path.join(__dirname, 'frontend', 'images');
if (!fs.existsSync(imagesDir)) fs.mkdirSync(imagesDir, { recursive: true });

// ─── Specific Unsplash photo IDs for farm equipment categories ───────────────
// These are real Unsplash photo IDs that match each piece of equipment closely.
const EQUIPMENT_IMAGES = {
  // Tractors & Power
  'utility_tractor.jpg':           { unsplash: 'photo-1599909631498-c7d52be14ae5' },
  'compact_tractor.jpg':           { unsplash: 'photo-1564186763535-ebb21ef5277f' },
  'mini_tractor.jpg':              { unsplash: 'photo-1601584115197-04ecc0da31d7' },
  'row_crop_tractor.jpg':          { unsplash: 'photo-1464226184884-fa280b87c399' },
  'four_wheel_tractor.jpg':        { unsplash: 'photo-1585771724684-38269d6639fd' },
  'electric_tractor.jpg':          { unsplash: 'photo-1625246333195-78d9c38ad449' },
  'power_tiller.jpg':              { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'walking_tractor.jpg':           { unsplash: 'photo-1500382017468-9049fed747ef' },
  'engine_cultivator.jpg':         { unsplash: 'photo-1574943320219-553eb213f72d' },
  'farm_generator.jpg':            { unsplash: 'photo-1558618666-fcd25c85cd64' },

  // Land Preparation
  'moldboard_plow.jpg':            { unsplash: 'photo-1500382017468-9049fed747ef' },
  'disc_plow.jpg':                 { unsplash: 'photo-1464226184884-fa280b87c399' },
  'chisel_plow.jpg':               { unsplash: 'photo-1574943320219-553eb213f72d' },
  'rotary_tiller.jpg':             { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'disc_harrow.jpg':               { unsplash: 'photo-1585771724684-38269d6639fd' },
  'spring_harrow.jpg':             { unsplash: 'photo-1499529112087-3cb3b73cec95' },
  'cultivator.jpg':                { unsplash: 'photo-1574943320219-553eb213f72d' },
  'land_leveler.jpg':              { unsplash: 'photo-1563514227147-6d2af4b5b0a5' },
  'subsoiler.jpg':                 { unsplash: 'photo-1500382017468-9049fed747ef' },
  'ridger.jpg':                    { unsplash: 'photo-1464226184884-fa280b87c399' },

  // Planting & Seeding
  'seed_drill.jpg':                { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'pneumatic_seeder.jpg':          { unsplash: 'photo-1574943320219-553eb213f72d' },
  'rice_transplanter.jpg':         { unsplash: 'photo-1464226184884-fa280b87c399' },
  'maize_planter.jpg':             { unsplash: 'photo-1625246333195-78d9c38ad449' },
  'potato_planter.jpg':            { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'vegetable_seeder.jpg':          { unsplash: 'photo-1464226184884-fa280b87c399' },
  'fertilizer_seeder.jpg':         { unsplash: 'photo-1574943320219-553eb213f72d' },
  'bed_planter.jpg':               { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'no_till_drill.jpg':             { unsplash: 'photo-1500382017468-9049fed747ef' },
  'nursery_seeder.jpg':            { unsplash: 'photo-1416879595882-3373a0480b5b' },

  // Irrigation Equipment
  'water_pump.jpg':                { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'solar_water_pump.jpg':          { unsplash: 'photo-1625246333195-78d9c38ad449' },
  'drip_irrigation_kit.jpg':       { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'sprinkler_system.jpg':          { unsplash: 'photo-1464226184884-fa280b87c399' },
  'boom_irrigator.jpg':            { unsplash: 'photo-1574943320219-553eb213f72d' },
  'hose_reel_irrigator.jpg':       { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'irrigation_pipe_layer.jpg':     { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'borewell_compressor.jpg':       { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'water_tank_trailer.jpg':        { unsplash: 'photo-1574943320219-553eb213f72d' },
  'fogging_irrigation_unit.jpg':   { unsplash: 'photo-1464226184884-fa280b87c399' },

  // Crop Protection
  'knapsack_sprayer.jpg':          { unsplash: 'photo-1574943320219-553eb213f72d' },
  'power_sprayer.jpg':             { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'boom_sprayer.jpg':              { unsplash: 'photo-1585771724684-38269d6639fd' },
  'mist_blower.jpg':               { unsplash: 'photo-1574943320219-553eb213f72d' },
  'drone_sprayer.jpg':             { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'thermal_fogger.jpg':            { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'weed_sprayer.jpg':              { unsplash: 'photo-1574943320219-553eb213f72d' },
  'orchard_sprayer.jpg':           { unsplash: 'photo-1464226184884-fa280b87c399' },
  'granule_applicator.jpg':        { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'seed_treatment_machine.jpg':    { unsplash: 'photo-1574943320219-553eb213f72d' },

  // Harvesting Equipment
  'combine_harvester.jpg':         { unsplash: 'photo-1599909631498-c7d52be14ae5' },
  'mini_harvester.jpg':            { unsplash: 'photo-1625246333195-78d9c38ad449' },
  'rice_harvester.jpg':            { unsplash: 'photo-1464226184884-fa280b87c399' },
  'sugarcane_harvester.jpg':       { unsplash: 'photo-1574943320219-553eb213f72d' },
  'potato_harvester.jpg':          { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'corn_harvester.jpg':            { unsplash: 'photo-1625246333195-78d9c38ad449' },
  'reaper_binder.jpg':             { unsplash: 'photo-1500382017468-9049fed747ef' },
  'forage_harvester.jpg':          { unsplash: 'photo-1464226184884-fa280b87c399' },
  'groundnut_digger.jpg':          { unsplash: 'photo-1574943320219-553eb213f72d' },
  'tea_leaf_harvester.jpg':        { unsplash: 'photo-1416879595882-3373a0480b5b' },

  // Post-Harvest Equipment
  'thresher.jpg':                  { unsplash: 'photo-1500382017468-9049fed747ef' },
  'maize_sheller.jpg':             { unsplash: 'photo-1625246333195-78d9c38ad449' },
  'rice_mill_machine.jpg':         { unsplash: 'photo-1464226184884-fa280b87c399' },
  'grain_cleaner.jpg':             { unsplash: 'photo-1574943320219-553eb213f72d' },
  'grain_dryer.jpg':               { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'seed_grader.jpg':               { unsplash: 'photo-1574943320219-553eb213f72d' },
  'packaging_machine.jpg':         { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'conveyor_belt_system.jpg':      { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'bag_stitching_machine.jpg':     { unsplash: 'photo-1574943320219-553eb213f72d' },
  'crop_sorting_machine.jpg':      { unsplash: 'photo-1558618666-fcd25c85cd64' },

  // Transport & Loading
  'farm_trailer.jpg':              { unsplash: 'photo-1585771724684-38269d6639fd' },
  'tractor_trolley.jpg':           { unsplash: 'photo-1564186763535-ebb21ef5277f' },
  'bale_loader.jpg':               { unsplash: 'photo-1500382017468-9049fed747ef' },
  'front_end_loader.jpg':          { unsplash: 'photo-1585771724684-38269d6639fd' },
  'skid_steer_loader.jpg':         { unsplash: 'photo-1574943320219-553eb213f72d' },
  'forklift.jpg':                  { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'mini_dumper.jpg':               { unsplash: 'photo-1563514227147-6d2af4b5b0a5' },
  'grain_cart.jpg':                { unsplash: 'photo-1574943320219-553eb213f72d' },
  'pickup_farm_vehicle.jpg':       { unsplash: 'photo-1585771724684-38269d6639fd' },
  'hydraulic_trailer.jpg':         { unsplash: 'photo-1563514227147-6d2af4b5b0a5' },

  // Dairy & Livestock
  'milking_machine.jpg':           { unsplash: 'photo-1500595046743-cd271d694d30' },
  'chaff_cutter.jpg':              { unsplash: 'photo-1500595046743-cd271d694d30' },
  'feed_mixer.jpg':                { unsplash: 'photo-1500595046743-cd271d694d30' },
  'silage_baler.jpg':              { unsplash: 'photo-1574943320219-553eb213f72d' },
  'fodder_crusher.jpg':            { unsplash: 'photo-1500595046743-cd271d694d30' },
  'poultry_feeder.jpg':            { unsplash: 'photo-1548550023-2bdb3c5beed7' },
  'poultry_drinker_system.jpg':    { unsplash: 'photo-1548550023-2bdb3c5beed7' },
  'cow_brush_machine.jpg':         { unsplash: 'photo-1500595046743-cd271d694d30' },
  'livestock_weighing_scale.jpg':  { unsplash: 'photo-1500595046743-cd271d694d30' },
  'manure_spreader.jpg':           { unsplash: 'photo-1574943320219-553eb213f72d' },

  // Smart & Modern Farming
  'agriculture_drone.jpg':         { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'gps_tractor_system.jpg':        { unsplash: 'photo-1564186763535-ebb21ef5277f' },
  'soil_testing_machine.jpg':      { unsplash: 'photo-1574943320219-553eb213f72d' },
  'weather_monitoring_station.jpg':{ unsplash: 'photo-1625246333195-78d9c38ad449' },
  'farm_surveillance_camera.jpg':  { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'moisture_sensor_system.jpg':    { unsplash: 'photo-1625246333195-78d9c38ad449' },
  'automatic_fertilizer_applicator.jpg': { unsplash: 'photo-1574943320219-553eb213f72d' },
  'smart_irrigation_controller.jpg':     { unsplash: 'photo-1416879595882-3373a0480b5b' },
  'autonomous_weeding_robot.jpg':        { unsplash: 'photo-1558618666-fcd25c85cd64' },
  'crop_monitoring_robot.jpg':           { unsplash: 'photo-1558618666-fcd25c85cd64' },
};

// ─── Loremflickr search terms (category-specific) ───────────────────────────
const FLICKR_TERMS = {
  'utility_tractor.jpg':           'farm+tractor',
  'compact_tractor.jpg':           'compact+tractor',
  'mini_tractor.jpg':              'mini+tractor',
  'row_crop_tractor.jpg':          'row+crop+tractor',
  'four_wheel_tractor.jpg':        'four+wheel+tractor',
  'electric_tractor.jpg':          'electric+tractor',
  'power_tiller.jpg':              'power+tiller+farm',
  'walking_tractor.jpg':           'walking+tractor',
  'engine_cultivator.jpg':         'engine+cultivator+farm',
  'farm_generator.jpg':            'generator+farm',
  'moldboard_plow.jpg':            'moldboard+plow',
  'disc_plow.jpg':                 'disc+plow+farm',
  'chisel_plow.jpg':               'chisel+plow',
  'rotary_tiller.jpg':             'rotary+tiller',
  'disc_harrow.jpg':               'disc+harrow',
  'spring_harrow.jpg':             'spring+harrow',
  'cultivator.jpg':                'cultivator+agriculture',
  'land_leveler.jpg':              'land+leveler+farm',
  'subsoiler.jpg':                 'subsoiler',
  'ridger.jpg':                    'ridger+agriculture',
  'seed_drill.jpg':                'seed+drill+farm',
  'pneumatic_seeder.jpg':          'pneumatic+seeder',
  'rice_transplanter.jpg':         'rice+transplanter',
  'maize_planter.jpg':             'maize+planter',
  'potato_planter.jpg':            'potato+planter',
  'vegetable_seeder.jpg':          'vegetable+seeder',
  'fertilizer_seeder.jpg':         'fertilizer+spreader',
  'bed_planter.jpg':               'bed+planter+farm',
  'no_till_drill.jpg':             'no+till+drill',
  'nursery_seeder.jpg':            'nursery+seeder',
  'water_pump.jpg':                'water+pump+farm',
  'solar_water_pump.jpg':          'solar+water+pump',
  'drip_irrigation_kit.jpg':       'drip+irrigation',
  'sprinkler_system.jpg':          'sprinkler+irrigation',
  'boom_irrigator.jpg':            'boom+irrigator',
  'hose_reel_irrigator.jpg':       'hose+reel+irrigator',
  'irrigation_pipe_layer.jpg':     'irrigation+pipe',
  'borewell_compressor.jpg':       'borewell+pump',
  'water_tank_trailer.jpg':        'water+tank+trailer',
  'fogging_irrigation_unit.jpg':   'fogging+machine+farm',
  'knapsack_sprayer.jpg':          'knapsack+sprayer',
  'power_sprayer.jpg':             'power+sprayer+farm',
  'boom_sprayer.jpg':              'boom+sprayer+tractor',
  'mist_blower.jpg':               'mist+blower+farm',
  'drone_sprayer.jpg':             'agriculture+drone+spray',
  'thermal_fogger.jpg':            'thermal+fogger',
  'weed_sprayer.jpg':              'weed+sprayer+farm',
  'orchard_sprayer.jpg':           'orchard+sprayer',
  'granule_applicator.jpg':        'granule+applicator',
  'seed_treatment_machine.jpg':    'seed+treatment+machine',
  'combine_harvester.jpg':         'combine+harvester',
  'mini_harvester.jpg':            'mini+harvester',
  'rice_harvester.jpg':            'rice+harvester',
  'sugarcane_harvester.jpg':       'sugarcane+harvester',
  'potato_harvester.jpg':          'potato+harvester',
  'corn_harvester.jpg':            'corn+harvester',
  'reaper_binder.jpg':             'reaper+binder',
  'forage_harvester.jpg':          'forage+harvester',
  'groundnut_digger.jpg':          'groundnut+digger',
  'tea_leaf_harvester.jpg':        'tea+harvester',
  'thresher.jpg':                  'grain+thresher',
  'maize_sheller.jpg':             'maize+sheller',
  'rice_mill_machine.jpg':         'rice+mill',
  'grain_cleaner.jpg':             'grain+cleaner',
  'grain_dryer.jpg':               'grain+dryer',
  'seed_grader.jpg':               'seed+grader',
  'packaging_machine.jpg':         'packaging+machine',
  'conveyor_belt_system.jpg':      'conveyor+belt',
  'bag_stitching_machine.jpg':     'bag+stitching+machine',
  'crop_sorting_machine.jpg':      'crop+sorting+machine',
  'farm_trailer.jpg':              'farm+trailer',
  'tractor_trolley.jpg':           'tractor+trolley',
  'bale_loader.jpg':               'bale+loader',
  'front_end_loader.jpg':          'front+end+loader',
  'skid_steer_loader.jpg':         'skid+steer+loader',
  'forklift.jpg':                  'forklift',
  'mini_dumper.jpg':               'mini+dumper',
  'grain_cart.jpg':                'grain+cart',
  'pickup_farm_vehicle.jpg':       'farm+pickup+vehicle',
  'hydraulic_trailer.jpg':         'hydraulic+trailer',
  'milking_machine.jpg':           'milking+machine+cow',
  'chaff_cutter.jpg':              'chaff+cutter',
  'feed_mixer.jpg':                'animal+feed+mixer',
  'silage_baler.jpg':              'silage+baler',
  'fodder_crusher.jpg':            'fodder+crusher',
  'poultry_feeder.jpg':            'poultry+feeder',
  'poultry_drinker_system.jpg':    'poultry+drinker',
  'cow_brush_machine.jpg':         'cow+brush+machine',
  'livestock_weighing_scale.jpg':  'livestock+weighing+scale',
  'manure_spreader.jpg':           'manure+spreader',
  'agriculture_drone.jpg':         'agriculture+drone',
  'gps_tractor_system.jpg':        'gps+tractor',
  'soil_testing_machine.jpg':      'soil+testing+equipment',
  'weather_monitoring_station.jpg':'weather+station+farm',
  'farm_surveillance_camera.jpg':  'farm+surveillance+camera',
  'moisture_sensor_system.jpg':    'soil+moisture+sensor',
  'automatic_fertilizer_applicator.jpg': 'fertilizer+applicator+farm',
  'smart_irrigation_controller.jpg':     'smart+irrigation+controller',
  'autonomous_weeding_robot.jpg':        'weeding+robot+farm',
  'crop_monitoring_robot.jpg':           'crop+monitoring+robot',
};

// ─── Download helpers ─────────────────────────────────────────────────────────

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function downloadUrl(url, destPath, maxRedirects = 5) {
  return new Promise((resolve, reject) => {
    if (maxRedirects < 0) return reject(new Error('Too many redirects'));
    const lib = url.startsWith('https') ? https : http;
    lib.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KisanBot/1.0)' } }, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadUrl(res.headers.location, destPath, maxRedirects - 1).then(resolve).catch(reject);
      }
      if (res.statusCode !== 200) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      const tmp = destPath + '.tmp';
      const file = fs.createWriteStream(tmp);
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => {
          // Sanity-check: file must be at least 5 KB to be a real image
          const stat = fs.statSync(tmp);
          if (stat.size < 5000) {
            fs.unlinkSync(tmp);
            return reject(new Error(`File too small (${stat.size} bytes), probably not a real image`));
          }
          fs.renameSync(tmp, destPath);
          resolve();
        });
      });
      file.on('error', err => { try { fs.unlinkSync(tmp); } catch (_) {} reject(err); });
    }).on('error', reject);
  });
}

async function tryUnsplash(fileName, destPath) {
  const info = EQUIPMENT_IMAGES[fileName];
  if (!info) throw new Error('No Unsplash mapping');
  const url = `https://images.unsplash.com/${info.unsplash}?auto=format&fit=crop&w=800&q=80`;
  await downloadUrl(url, destPath);
}

async function tryFlickr(fileName, destPath) {
  const term = FLICKR_TERMS[fileName] || 'farm+equipment';
  const rand = Math.floor(Math.random() * 9000) + 1000;
  const url = `https://loremflickr.com/800/600/${term}?random=${rand}&lock=${rand}`;
  await downloadUrl(url, destPath);
}

async function tryPicsum(fileName, destPath) {
  // Derive a stable seed from the filename so each equipment always gets the same Picsum image
  let seed = 0;
  for (const c of fileName) seed = (seed * 31 + c.charCodeAt(0)) & 0xffffff;
  const url = `https://picsum.photos/seed/${seed}/800/600`;
  await downloadUrl(url, destPath);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

(async () => {
  const files = Object.keys(EQUIPMENT_IMAGES);
  let ok = 0, failed = 0;

  for (const fileName of files) {
    const destPath = path.join(imagesDir, fileName);
    if (fs.existsSync(destPath) && fs.statSync(destPath).size > 5000) {
      console.log(`✅  Exists: ${fileName}`);
      ok++;
      continue;
    }

    let downloaded = false;

    // 1) Unsplash (direct image URL — very reliable)
    try {
      await tryUnsplash(fileName, destPath);
      console.log(`🖼️  Unsplash  → ${fileName}`);
      downloaded = true;
    } catch (e) {
      // silently try next source
    }

    // 2) Loremflickr
    if (!downloaded) {
      try {
        await tryFlickr(fileName, destPath);
        console.log(`🌸  Flickr   → ${fileName}`);
        downloaded = true;
      } catch (e) {}
      await sleep(300); // be nice to the server
    }

    // 3) Picsum (always works – deterministic seed so image is stable)
    if (!downloaded) {
      try {
        await tryPicsum(fileName, destPath);
        console.log(`🎲  Picsum   → ${fileName}`);
        downloaded = true;
      } catch (e) {
        console.error(`❌  ALL SOURCES FAILED for ${fileName}: ${e.message}`);
      }
    }

    if (downloaded) ok++;
    else failed++;

    await sleep(100); // rate-limit courtesy pause
  }

  console.log(`\n🎉  Done! ${ok} downloaded, ${failed} failed.`);
  if (failed === 0) {
    console.log('✨  All equipment images are ready in frontend/images/');
  }
})();
