package ru.kroblus.my_mall.dto.validation;

import static java.lang.annotation.ElementType.ANNOTATION_TYPE;
import static java.lang.annotation.ElementType.FIELD;
import static java.lang.annotation.ElementType.METHOD;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.Documented;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import java.util.Map;
import org.springframework.web.servlet.HandlerMapping;
import ru.kroblus.my_mall.service.catalog.CategoryService;


/**
 * Validate that the categoryName value isn't taken yet.
 */
@Target({ FIELD, METHOD, ANNOTATION_TYPE })
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Constraint(
        validatedBy = CategoryNameUnique.CategoryCategoryNameUniqueValidator.class
)
public @interface CategoryNameUnique {

    String message() default "{Exists.category.categoryName}";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class CategoryCategoryNameUniqueValidator implements ConstraintValidator<CategoryNameUnique, String> {

        private final CategoryService categoryService;
        private final HttpServletRequest request;

        public CategoryCategoryNameUniqueValidator(final CategoryService categoryService,
                final HttpServletRequest request) {
            this.categoryService = categoryService;
            this.request = request;
        }

        @Override
        public boolean isValid(final String value, final ConstraintValidatorContext cvContext) {
            if (value == null) {
                // no value present
                return true;
            }
            @SuppressWarnings("unchecked") final Map<String, String> pathVariables =
                    ((Map<String, String>)request.getAttribute(HandlerMapping.URI_TEMPLATE_VARIABLES_ATTRIBUTE));
            final String currentId = pathVariables.get("categoryId");
            if (currentId != null && value.equalsIgnoreCase(categoryService.get(Integer.parseInt(currentId)).getCategoryName())) {
                // value hasn't changed
                return true;
            }
            return !categoryService.categoryNameExists(value);
        }

    }

}
