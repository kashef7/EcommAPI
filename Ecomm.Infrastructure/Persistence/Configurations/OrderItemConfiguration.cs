using Ecomm.Domain.Entities.OrderItems;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Ecomm.Infrastructure.Persistence.Configurations;

public class OrderItemConfiguration : IEntityTypeConfiguration<OrderItem>
{
    public void Configure(EntityTypeBuilder<OrderItem> builder)
    {
        builder.HasKey(x => x.Id);
        
        builder.Property(x => x.Id).ValueGeneratedNever();
        
        builder.HasIndex(x => new { x.OrderId, x.VariantId })
            .IsUnique();
        
        builder.HasOne(x => x.Variant)
            .WithMany()
            .HasForeignKey(x => x.VariantId)
            .OnDelete(DeleteBehavior.Restrict);
        builder.Property(x => x.ProductName)
            .IsRequired()
            .HasMaxLength(200);
        builder.Property(x => x.VariantLabel)
            .IsRequired()
            .HasMaxLength(200);
        builder.Property(x => x.Quantity)
            .IsRequired();
        builder.Property(x => x.UnitPrice)
            .IsRequired()
            .HasPrecision(18, 2);
        builder.Property(x => x.ImageUrl)
            .HasMaxLength(2048);

        builder.ToTable(t => t.HasCheckConstraint(
            "CK_OrderItems_Quantity_Positive",
            "\"Quantity\" > 0"));
    }
}