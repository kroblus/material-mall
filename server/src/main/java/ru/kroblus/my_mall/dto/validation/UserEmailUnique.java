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
import ru.kroblus.my_mall.service.user.UserService;


/**
 * Validate that the email value isn't taken yet.
 */
@Target({ FIELD, METHOD, ANNOTATION_TYPE })
@Retention(RetentionPolicy.RUNTIME)
@Documented
@Constraint(
        validatedBy = UserEmailUnique.UsersEmailUniqueValidator.class
)
public @interface UserEmailUnique {

    String message() default "{Exists.users.email}";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class UsersEmailUniqueValidator implements ConstraintValidator<UserEmailUnique, String> {

        private final UserService usersService;
        private final HttpServletRequest request;

        public UsersEmailUniqueValidator(final UserService usersService,
                final HttpServletRequest request) {
            this.usersService = usersService;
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
            final String currentId = pathVariables.get("userId");
            if (currentId != null && value.equalsIgnoreCase(usersService.get(Integer.parseInt(currentId)).getEmail())) {
                // value hasn't changed
                return true;
            }
            return !usersService.emailExists(value);
        }

    }

}
