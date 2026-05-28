package ru.kroblus.my_mall.api;

import io.swagger.v3.oas.annotations.responses.ApiResponse;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.kroblus.my_mall.dto.response.ProductViewDTO;
import ru.kroblus.my_mall.service.UserProductActivityService;

@RestController
@RequestMapping(produces = MediaType.APPLICATION_JSON_VALUE)
public class UserProductActivityApi {

    private final UserProductActivityService activityService;

    public UserProductActivityApi(final UserProductActivityService activityService) {
        this.activityService = activityService;
    }

    @GetMapping("/api/users/{userId}/favorites")
    public ResponseEntity<List<ProductViewDTO>> getFavorites(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(activityService.getFavorites(userId));
    }

    @PostMapping("/api/users/{userId}/favorites/{productId}")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<ProductViewDTO> addFavorite(
            @PathVariable(name = "userId") final Integer userId,
            @PathVariable(name = "productId") final Integer productId) {
        return new ResponseEntity<>(activityService.addFavorite(userId, productId), HttpStatus.CREATED);
    }

    @DeleteMapping("/api/users/{userId}/favorites/{productId}")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> removeFavorite(
            @PathVariable(name = "userId") final Integer userId,
            @PathVariable(name = "productId") final Integer productId) {
        activityService.removeFavorite(userId, productId);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/users/{userId}/history")
    public ResponseEntity<List<ProductViewDTO>> getHistory(
            @PathVariable(name = "userId") final Integer userId) {
        return ResponseEntity.ok(activityService.getHistory(userId));
    }

    @PostMapping("/api/users/{userId}/history/{productId}")
    @ApiResponse(responseCode = "201")
    public ResponseEntity<ProductViewDTO> recordHistory(
            @PathVariable(name = "userId") final Integer userId,
            @PathVariable(name = "productId") final Integer productId) {
        return new ResponseEntity<>(activityService.recordHistory(userId, productId), HttpStatus.CREATED);
    }

    @DeleteMapping("/api/users/{userId}/history/{productId}")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> removeHistory(
            @PathVariable(name = "userId") final Integer userId,
            @PathVariable(name = "productId") final Integer productId) {
        activityService.removeHistory(userId, productId);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/api/users/{userId}/history")
    @ApiResponse(responseCode = "204")
    public ResponseEntity<Void> clearHistory(
            @PathVariable(name = "userId") final Integer userId) {
        activityService.clearHistory(userId);
        return ResponseEntity.noContent().build();
    }

}
