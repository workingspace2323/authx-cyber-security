/**
 * Advanced Risk Scoring Algorithm for AuthX
 * Evaluates login requests across 4 dimensions
 */

const calculateTimeRisk = () => {
  const hour = new Date().getHours();

  // Night hours (23:00-06:00)
  if (hour >= 23 || hour < 6) {
    return 60;
  }
  // Early morning (06:00-09:00)
  else if (hour >= 6 && hour < 9) {
    return 30;
  }
  // Business hours (09:00-23:00)
  return 10;
};

const calculateAttemptsRisk = (failedAttempts) => {
  if (failedAttempts >= 5) {
    return 80;
  } else if (failedAttempts >= 3) {
    return 60;
  } else if (failedAttempts >= 1) {
    return 30;
  }
  return 0;
};

const calculateDeviceRisk = (isTrustedDevice, isNewDevice) => {
  if (isNewDevice) {
    return 40;
  } else if (isTrustedDevice) {
    return 10;
  }
  return 20;
};

const calculateBehaviorRisk = (typingSpeed, previousBehavior) => {
  // Check for unusual typing patterns
  if (!typingSpeed) {
    return 25; // Unknown
  }

  const normalMin = 1.0;
  const normalMax = 3.0;

  // Very fast or very slow typing
  if (typingSpeed < 0.5 || typingSpeed > 5) {
    return 50;
  }
  // Slightly unusual
  else if (typingSpeed < normalMin || typingSpeed > normalMax) {
    return 30;
  }
  // Normal pattern
  return 10;
};

const calculateLocationRisk = (currentLocation, previousLocations) => {
  if (!previousLocations || previousLocations.length === 0) {
    return 20; // Unknown location
  }

  // Check for impossible travel
  const lastLocation = previousLocations[0];
  const distanceKm = calculateDistance(
    currentLocation.latitude,
    currentLocation.longitude,
    lastLocation.latitude,
    lastLocation.longitude
  );

  // Rough speed check: average aircraft speed is ~900 km/h, need at least 5 min between logins
  const timeSinceLastLogin = (Date.now() - lastLocation.timestamp) / (1000 * 60 * 5); // In 5-minute intervals

  if (distanceKm / timeSinceLastLogin > 900) {
    return 70; // Impossible travel
  } else if (distanceKm > 500) {
    return 40;
  } else if (distanceKm > 100) {
    return 20;
  }

  return 5; // Same location
};

const calculateGeoVelocityRisk = (newLocation, lastLocation) => {
  if (!lastLocation) {
    return 0;
  }

  const distance = calculateDistance(
    newLocation.latitude,
    newLocation.longitude,
    lastLocation.latitude,
    lastLocation.longitude
  );

  const timeMinutes = (Date.now() - lastLocation.timestamp) / (1000 * 60);
  const kmPerMinute = distance / timeMinutes;

  // Approximately 900 km/h max commercial flight speed
  const maxKmPerMinute = 15;

  if (kmPerMinute > maxKmPerMinute) {
    return Math.min(70, (kmPerMinute / maxKmPerMinute) * 70);
  }

  return 0;
};

/**
 * Haversine formula to calculate distance between two points
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * Main risk calculation function
 */
const calculateRiskScore = (riskFactors) => {
  const weights = {
    time: 0.2,
    attempts: 0.3,
    device: 0.25,
    behavior: 0.15,
    location: 0.1,
  };

  const riskScore =
    riskFactors.time * weights.time +
    riskFactors.attempts * weights.attempts +
    riskFactors.device * weights.device +
    riskFactors.behavior * weights.behavior +
    (riskFactors.location || 0) * weights.location;

  return Math.round(riskScore);
};

const getRiskLevel = (riskScore) => {
  const highThreshold = parseInt(process.env.HIGH_RISK_THRESHOLD || 70);
  const mediumThreshold = parseInt(process.env.MEDIUM_RISK_THRESHOLD || 40);

  if (riskScore >= highThreshold) {
    return 'HIGH';
  } else if (riskScore >= mediumThreshold) {
    return 'MEDIUM';
  }
  return 'LOW';
};

const requiresMFA = (riskScore) => {
  const mediumThreshold = parseInt(process.env.MEDIUM_RISK_THRESHOLD || 40);
  return riskScore >= mediumThreshold;
};

const requiresEnhancedVerification = (riskScore) => {
  const highThreshold = parseInt(process.env.HIGH_RISK_THRESHOLD || 70);
  return riskScore >= highThreshold;
};

const generateRiskAssessment = (user, loginContext) => {
  const riskFactors = {
    time: calculateTimeRisk(),
    attempts: calculateAttemptsRisk(user.failedLoginAttempts),
    device: calculateDeviceRisk(loginContext.isTrustedDevice, loginContext.isNewDevice),
    behavior: calculateBehaviorRisk(loginContext.typingSpeed),
    location: loginContext.location ? calculateLocationRisk(loginContext.location, user.loginHistory) : 0,
  };

  const riskScore = calculateRiskScore(riskFactors);
  const riskLevel = getRiskLevel(riskScore);

  return {
    riskScore,
    riskLevel,
    riskFactors,
    requiresMFA: requiresMFA(riskScore),
    requiresEnhancedVerification: requiresEnhancedVerification(riskScore),
    warnings: generateWarnings(riskScore, riskFactors),
  };
};

const generateWarnings = (riskScore, riskFactors) => {
  const warnings = [];

  if (riskFactors.time >= 60) {
    warnings.push('Unusual login time detected');
  }

  if (riskFactors.attempts >= 30) {
    warnings.push('Multiple failed login attempts detected');
  }

  if (riskFactors.device >= 40) {
    warnings.push('Unrecognized device');
  }

  if (riskFactors.behavior >= 50) {
    warnings.push('Unusual typing pattern detected');
  }

  if (riskFactors.location >= 40) {
    warnings.push('Unusual location detected');
  }

  return warnings;
};

export {
  calculateTimeRisk,
  calculateAttemptsRisk,
  calculateDeviceRisk,
  calculateBehaviorRisk,
  calculateLocationRisk,
  calculateGeoVelocityRisk,
  calculateRiskScore,
  getRiskLevel,
  requiresMFA,
  requiresEnhancedVerification,
  generateRiskAssessment,
  generateWarnings,
  calculateDistance,
};
