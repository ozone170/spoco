import cron from 'node-cron';
import { fetchWeatherBundle } from '../services/openMeteo';
import { fetchRecentSeismicEvents } from '../services/usgsSeismic';
import { getNorthKarnatakaDrought } from '../services/droughtEngine';
import { evaluateThreatState } from '../services/threatEngine';
import { broadcastPushNotification } from '../routes/push';

export function startAlertCron(): void {
  cron.schedule('*/15 * * * *', async () => {
    try {
      const [weather, seismic, drought] = await Promise.all([
        fetchWeatherBundle(16.8302, 75.71, 'Vijayapura'),
        fetchRecentSeismicEvents(),
        getNorthKarnatakaDrought(),
      ]);

      const assessment = evaluateThreatState(weather, seismic, drought.districts);
      if (assessment.overallLevel === 'Emergency' && assessment.alerts.length > 0) {
        const top = assessment.alerts[0];
        await broadcastPushNotification({
          title: `RED ALERT: ${top.title}`,
          body: top.summary,
          tag: top.id,
          url: '/',
        });
      }
      console.log(
        `[CRON] Threat check complete: ${assessment.overallLevel} (${assessment.alerts.length} alerts)`
      );
    } catch (err) {
      console.warn('[CRON] Background alert check failed:', err);
    }
  });
}
