package ru.kroblus.my_mall.service.catalog;

import java.util.List;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import ru.kroblus.my_mall.entity.Category;
import ru.kroblus.my_mall.entity.Product;
import ru.kroblus.my_mall.dto.CategoryDTO;
import ru.kroblus.my_mall.repository.CategoryRepository;
import ru.kroblus.my_mall.repository.ProductRepository;
import ru.kroblus.my_mall.exception.NotFoundException;
import ru.kroblus.my_mall.exception.ReferencedWarning;


@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final ProductRepository productsRepository;

    public CategoryService(final CategoryRepository categoryRepository,
            final ProductRepository productsRepository) {
        this.categoryRepository = categoryRepository;
        this.productsRepository = productsRepository;
    }

    public List<CategoryDTO> findAll() {
        final List<Category> categories = categoryRepository.findAll(Sort.by("categoryId"));
        return categories.stream()
                .map(category -> mapToDTO(category, new CategoryDTO()))
                .toList();
    }

    public CategoryDTO get(final Integer categoryId) {
        return categoryRepository.findById(categoryId)
                .map(category -> mapToDTO(category, new CategoryDTO()))
                .orElseThrow(NotFoundException::new);
    }

    public Integer create(final CategoryDTO categoryDTO) {
        final Category category = new Category();
        mapToEntity(categoryDTO, category);
        return categoryRepository.save(category).getCategoryId();
    }

    public void update(final Integer categoryId, final CategoryDTO categoryDTO) {
        final Category category = categoryRepository.findById(categoryId)
                .orElseThrow(NotFoundException::new);
        mapToEntity(categoryDTO, category);
        categoryRepository.save(category);
    }

    public void delete(final Integer categoryId) {
        categoryRepository.deleteById(categoryId);
    }

    private CategoryDTO mapToDTO(final Category category, final CategoryDTO categoryDTO) {
        categoryDTO.setCategoryId(category.getCategoryId());
        categoryDTO.setCategoryName(category.getCategoryName());
        return categoryDTO;
    }

    private Category mapToEntity(final CategoryDTO categoryDTO, final Category category) {
        category.setCategoryName(categoryDTO.getCategoryName());
        return category;
    }

    public boolean categoryNameExists(final String categoryName) {
        return categoryRepository.existsByCategoryNameIgnoreCase(categoryName);
    }

    public ReferencedWarning getReferencedWarning(final Integer categoryId) {
        final ReferencedWarning referencedWarning = new ReferencedWarning();
        final Category category = categoryRepository.findById(categoryId)
                .orElseThrow(NotFoundException::new);
        final Product categoryProducts = productsRepository.findFirstByCategory(category);
        if (categoryProducts != null) {
            referencedWarning.setKey("category.products.category.referenced");
            referencedWarning.addParam(categoryProducts.getProductId());
            return referencedWarning;
        }
        return null;
    }

}
