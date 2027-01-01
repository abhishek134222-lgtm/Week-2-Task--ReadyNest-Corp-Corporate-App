package com.readynestcorp;

import com.readynestcorp.controller.HealthController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpStatus;
import org.springframework.test.web.servlet.MockMvc;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.SQLException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
class HealthReadinessTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void healthEndpointIsPublicAndReturns200WhenDatabaseReady() throws Exception {
        mockMvc.perform(get("/api/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.service").value("ReadyNestCorp"))
                .andExpect(jsonPath("$.timestamp").isNotEmpty());
    }

    @Test
    void healthEndpointReturns503WithoutSensitiveDetailsWhenDatabaseUnavailable() throws Exception {
        DataSource failingDataSource = mock(DataSource.class);
        when(failingDataSource.getConnection())
                .thenThrow(new SQLException("secret-db-password@internal-host:5432"));

        HealthController controller = new HealthController(failingDataSource);
        var response = controller.health();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().get("status")).isEqualTo("STARTING");
        assertThat(response.getBody().toString())
                .doesNotContain("secret-db-password")
                .doesNotContain("internal-host")
                .doesNotContain("SQLException");
    }

    @Test
    void healthEndpointReturns503WhenConnectionIsInvalid() throws Exception {
        DataSource dataSource = mock(DataSource.class);
        Connection connection = mock(Connection.class);
        when(dataSource.getConnection()).thenReturn(connection);
        when(connection.isValid(2)).thenReturn(false);

        HealthController controller = new HealthController(dataSource);
        var response = controller.health();

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().get("status")).isEqualTo("STARTING");
    }
}

