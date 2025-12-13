export function getSmartSchedule(timetable) {
  const now = new Date();
  
  // 1. Get current day (e.g., "Monday")
  const currentDay = now.toLocaleDateString("en-US", { weekday: "long" });
  
  // 2. Convert current time to minutes (e.g., 10:30 AM = 630 minutes)
  const currentMinutes = now.getHours() * 60 + now.getMinutes();

  // 3. Filter classes for TODAY
  const todaysClasses = timetable.filter((c) => c.day === currentDay);

  if (todaysClasses.length === 0) {
    return { title: "No classes today", time: "Relax!", isActive: false };
  }

  // 4. Find the active or next class
  for (const lesson of todaysClasses) {
    // Parse times "08:30 - 10:00"
    const [startStr, endStr] = lesson.time.split(" - ");
    const startMin = parseTime(startStr);
    const endMin = parseTime(endStr);

    // Scenario A: Class is happening RIGHT NOW
    if (currentMinutes >= startMin && currentMinutes < endMin) {
      return { 
        title: lesson.subject, 
        time: `Now until ${endStr} (Room ${lesson.room})`,
        isActive: true // We can use this to color it green
      };
    }

    // Scenario B: Class is UPCOMING
    if (currentMinutes < startMin) {
      return { 
        title: lesson.subject, 
        time: `Starts at ${startStr} (Room ${lesson.room})`,
        isActive: false
      };
    }
  }

  // Scenario C: All classes today are finished
  return { title: "Classes over", time: "See you tomorrow!", isActive: false };
}

// Helper to convert "08:30" to 510 (minutes)
function parseTime(timeStr) {
  const [hours, minutes] = timeStr.split(":").map(Number);
  return hours * 60 + minutes;
}