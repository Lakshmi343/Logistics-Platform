import React, { memo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Truck, MapPin, Activity } from 'lucide-react';
import { motion } from 'framer-motion';

// Fix for default Leaflet icon markers in React
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: markerIcon,
    shadowUrl: markerShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Professional Custom Icons
const hubIcon = L.divIcon({
  className: 'custom-hub-icon',
  html: `<div class="p-1 bg-cyan-500 rounded-full border-2 border-white shadow-lg animate-pulse"></div>`,
  iconSize: [12, 12]
});

const truckIcon = L.divIcon({
  className: 'custom-truck-icon',
  html: `<div class="p-2 bg-indigo-600 rounded-lg border border-indigo-400 shadow-xl text-white">
           <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
         </div>`,
  iconSize: [32, 32]
});

const LogisticsMap = ({ role, user, hubs = [], deliveries = [], drivers = [] }) => {
  // Filter Logic
  const visibleDeliveries = role === 'Driver' 
    ? deliveries.filter(d => d.driver?._id === user._id || d.driver === user._id)
    : deliveries;

  const center = visibleDeliveries.length > 0 && 
                 visibleDeliveries[0].sourceHub?.location?.lat && 
                 visibleDeliveries[0].sourceHub?.location?.lng
    ? [visibleDeliveries[0].sourceHub.location.lat, visibleDeliveries[0].sourceHub.location.lng]
    : [10.8505, 76.2711]; // Default center

  return (
    <div className="w-full h-full rounded-[2rem] overflow-hidden border-2 border-slate-800 shadow-3xl relative">
      <MapContainer 
        center={center} 
        zoom={role === 'Driver' ? 12 : 8} 
        style={{ height: '100%', width: '100%', background: '#0b1120' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />

        {/* Render Hubs with Validation */}
        {hubs.map((hub) => (
          hub.location?.lat && hub.location?.lng ? (
            <Marker 
              key={hub._id} 
              position={[hub.location.lat, hub.location.lng]} 
              icon={hubIcon}
            >
              <Popup className="custom-popup">
                <div className="p-2 text-slate-900">
                  <p className="font-black uppercase text-[10px] tracking-widest text-indigo-600">Logistics Hub</p>
                  <h4 className="font-bold text-sm">{hub.name}</h4>
                </div>
              </Popup>
            </Marker>
          ) : null
        ))}

        {/* Render Driver Movement with Validation */}
        {drivers.map((driver) => (
          driver.currentLiveLocation?.lat && driver.currentLiveLocation?.lng ? (
            <Marker 
              key={driver._id} 
              position={[driver.currentLiveLocation.lat, driver.currentLiveLocation.lng]} 
              icon={truckIcon}
            >
              <Popup>
                <div className="text-slate-900">
                  <p className="font-bold">{driver.name}</p>
                  <p className="text-[10px] uppercase font-black">{driver.role}</p>
                </div>
              </Popup>
            </Marker>
          ) : null
        ))}

        {/* Render Optimized Routes with Validation */}
        {visibleDeliveries.map((del) => {
          if (role === 'Driver' && drivers[0]?.currentLiveLocation?.lat && del.destinationHub?.location?.lat) {
             // Path from CURRENT POSITION to DESTINATION
             return (
              <Polyline
                key={del._id}
                positions={[
                  [drivers[0].currentLiveLocation.lat, drivers[0].currentLiveLocation.lng],
                  [del.destinationHub.location.lat, del.destinationHub.location.lng]
                ]}
                pathOptions={{ 
                  color: del.trafficAlert ? '#ef4444' : '#22d3ee',
                  weight: 5,
                  opacity: 0.8,
                  dashArray: del.trafficAlert ? '10, 10' : '0'
                }}
              />
            );
          }
          
          if (del.sourceHub?.location?.lat && del.destinationHub?.location?.lat) {
            return (
              <Polyline
                key={del._id}
                positions={[
                  [del.sourceHub.location.lat, del.sourceHub.location.lng],
                  [del.destinationHub.location.lat, del.destinationHub.location.lng]
                ]}
                pathOptions={{ 
                  color: del.trafficAlert ? '#ef4444' : '#22d3ee',
                  weight: role === 'Driver' ? 5 : 3,
                  opacity: 0.8,
                  dashArray: del.trafficAlert ? '10, 10' : '0'
                }}
              />
            );
          }
          return null;
        })}
      </MapContainer>

      {/* Strategic HUD Overlay */}
      <div className="absolute top-4 left-4 right-4 z-[1000] flex justify-between pointer-events-none">
        <motion.div 
          initial={{ x: -20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
          className="glass-panel px-4 py-2 flex items-center space-x-3 border-l-4 border-cyan-500 bg-[#0f172a]/80 backdrop-blur-md"
        >
          <div className="relative">
             <Activity className="w-4 h-4 text-cyan-400 animate-pulse" />
             <div className="absolute inset-0 bg-cyan-400/20 blur-sm rounded-full"></div>
          </div>
          <div>
            <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Telemetry Status</p>
            <p className="text-[10px] font-bold text-white uppercase tracking-tight">System Live • OSM Node</p>
          </div>
        </motion.div>

        {role === 'Driver' && visibleDeliveries.length > 0 && (
          <motion.div 
            initial={{ x: 20, opacity: 0 }} animate={{ x: 0, opacity: 1 }}
            className="glass-panel px-4 py-2 flex items-center space-x-3 border-r-4 border-indigo-500 bg-[#0f172a]/80 backdrop-blur-md text-right"
          >
            <div>
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest leading-none mb-1">Network Path</p>
              <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-tight">Optimal Route Locked</p>
            </div>
            <Truck className="w-4 h-4 text-indigo-400" />
          </motion.div>
        )}
      </div>

      {/* Map Controls - Visual Only */}
      <div className="absolute bottom-6 right-4 z-[1000] flex flex-col space-y-2 pointer-events-auto">
         <div className="w-10 h-20 glass-panel flex flex-col items-center justify-around border border-slate-700/50 bg-[#0f172a]/60">
            <button className="text-slate-400 hover:text-white transition-colors text-lg font-bold">+</button>
            <div className="w-4 h-[1px] bg-slate-800"></div>
            <button className="text-slate-400 hover:text-white transition-colors text-lg font-bold">-</button>
         </div>
      </div>
      
      <style>{`
        .leaflet-container { font-family: inherit; }
        .custom-popup .leaflet-popup-content-wrapper {
          background: white;
          border-radius: 12px;
          border: none;
        }
        .leaflet-popup-tip { background: white; }
      `}</style>
    </div>
  );
};

export default memo(LogisticsMap);
