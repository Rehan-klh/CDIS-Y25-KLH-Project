package edu.klh.folio.model;

import java.util.List;

public record CloudOverview(
        List<CloudService> services,
        List<CloudMetric> metrics,
        List<CloudLog> logs,
        List<String> architecture
) {
    public record CloudService(
            String id,
            String name,
            String group,
            String status,
            String description,
            String mockFile,
            String icon
    ) {
    }

    public record CloudMetric(String label, String value, String change) {
    }

    public record CloudLog(String time, String level, String message) {
    }
}
