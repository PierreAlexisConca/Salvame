package pe.edu.vallegrande.avsa.service;

import org.springframework.stereotype.Component;
import pe.edu.vallegrande.avsa.dto.AgrochemicalApplicationDetailResponse;
import pe.edu.vallegrande.avsa.dto.AgrochemicalApplicationResponse;
import pe.edu.vallegrande.avsa.model.AgrochemicalApplication;
import pe.edu.vallegrande.avsa.model.AgrochemicalApplicationDetail;

import java.util.List;

@Component
public class AgrochemicalApplicationResponseMapper {

    public AgrochemicalApplicationResponse toResponse(AgrochemicalApplication application,
                                                       List<AgrochemicalApplicationDetailResponse> details) {
        AgrochemicalApplicationResponse response = new AgrochemicalApplicationResponse();
        response.setId(application.getId());
        response.setApplicationNumber(application.getApplicationNumber());
        response.setFieldName(application.getFieldName());
        response.setAreaHectares(application.getAreaHectares());
        response.setApplicationDate(application.getApplicationDate());
        response.setResponsible(application.getResponsible());
        response.setTemperatureCelsius(application.getTemperatureCelsius());
        response.setHumidityPercentage(application.getHumidityPercentage());
        response.setWindConditions(application.getWindConditions());
        response.setStatus(application.getStatus());
        response.setRemarks(application.getRemarks());
        response.setTotalProducts(application.getTotalProducts());
        response.setTotalCost(application.getTotalCost());
        response.setCreatedAt(application.getCreatedAt());
        response.setDetails(details);
        return response;
    }

    public AgrochemicalApplicationDetailResponse toDetailResponse(AgrochemicalApplicationDetail detail) {
        AgrochemicalApplicationDetailResponse response = new AgrochemicalApplicationDetailResponse();
        response.setId(detail.getId());
        response.setAgrochemicalId(detail.getAgrochemicalId());
        response.setAgrochemicalName(detail.getAgrochemicalName());
        response.setCategory(detail.getCategory());
        response.setAppliedDose(detail.getAppliedDose());
        response.setUnitMeasure(detail.getUnitMeasure());
        response.setTreatedAreaHectares(detail.getTreatedAreaHectares());
        response.setUnitCost(detail.getUnitCost());
        response.setTotalCost(detail.getTotalCost());
        response.setRemark(detail.getRemark());
        return response;
    }
}
